import logger from '../helpers/logger.helper';
import { mapWajubPaymentStatus } from '../integrations/wajub/wajub.status';
import { PaymentStatus } from '../types/payment-status.types';
import { UUID } from '../types';
import { WajubResult, WajubTransaction } from '../types/wajub.types';

// Reconciliation against Wajub, kept free of TypeORM so it can be unit
// tested. PaymentService supplies the persistence callbacks.
//
// Every webhook and cron tick re-fetches the payment and compares, so running
// this twice, or for events that arrive out of order, is harmless.

type PaymentLike = {
  id: UUID | string;
  amount: number | string;
  currency?: string | null;
  status: PaymentStatus;
  externalReferenceId?: string | null;
  metadata?: Record<string, any> | null;
};

export type ReconcileSource = 'webhook' | 'cron' | 'manual' | 'initiation';

export type ReconcileOutcome =
  | 'updated'
  | 'unchanged'
  | 'lookup_failed'
  | 'amount_mismatch'
  | 'missing_reference';

export interface ReconcileDeps<P extends PaymentLike> {
  getPayment: (externalId: string) => Promise<WajubResult<WajubTransaction>>;
  updatePaymentStatus: (id: P['id'], status: PaymentStatus, metadata: Record<string, any>) => Promise<P>;
  updateMetadata: (id: P['id'], metadata: Record<string, any>) => Promise<void>;
  now?: () => Date;
}

const AMOUNT_TOLERANCE = 0.001;

export function resolveNextStatus(current: PaymentStatus, remote: PaymentStatus): PaymentStatus {
  // A captured payment never goes back: refunds are tracked separately.
  if (current === PaymentStatus.SUCCESSFUL) return current;
  // Never let a late "pending" reopen a failed payment...
  if (current === PaymentStatus.FAILED && remote === PaymentStatus.PENDING) return current;
  // ...but Wajub can move failed/cancelled/expired to succeeded when the
  // operator confirms late, and the money really was taken.
  return remote;
}

export async function reconcileWajubPayment<P extends PaymentLike>(
  payment: P,
  deps: ReconcileDeps<P>,
  options: { source: ReconcileSource; eventId?: string; transaction?: WajubTransaction } = {
    source: 'manual',
  },
): Promise<{ payment: P; outcome: ReconcileOutcome }> {
  const now = (deps.now ?? (() => new Date()))().toISOString();
  const externalId = payment.externalReferenceId;
  if (!externalId) return { payment, outcome: 'missing_reference' };

  const lookup = options.transaction
    ? { success: true, data: options.transaction }
    : await deps.getPayment(externalId);

  if (!lookup.success || !lookup.data) {
    logger.error('Wajub status lookup failed during reconciliation', {
      paymentId: payment.id,
      externalId,
      source: options.source,
      error: lookup.error,
    });
    await deps.updateMetadata(payment.id, {
      ...(payment.metadata || {}),
      wajubLastCheckedAt: now,
      wajubLastLookupError: lookup.error,
    });
    return { payment, outcome: 'lookup_failed' };
  }

  const remote = lookup.data;
  const baseMeta: Record<string, any> = {
    wajubLastStatus: remote.status,
    wajubLastCheckedAt: now,
    wajubLastCheckSource: options.source,
    ...(options.eventId ? { wajubLastEventId: options.eventId } : {}),
    ...(remote.channel ? { wajubChannel: remote.channel } : {}),
    ...(remote.receipt_url ? { wajubReceiptUrl: remote.receipt_url } : {}),
    ...(remote.failure_reason ? { wajubFailureReason: remote.failure_reason } : {}),
  };

  const expectedCurrency = (payment.currency || 'RWF').toUpperCase();
  const amountMismatch =
    Math.abs(Number(remote.amount) - Number(payment.amount)) > AMOUNT_TOLERANCE ||
    (remote.currency && remote.currency.toUpperCase() !== expectedCurrency);
  if (amountMismatch) {
    logger.error('Wajub transaction amount does not match payment', {
      paymentId: payment.id,
      externalId,
      expected: { amount: Number(payment.amount), currency: expectedCurrency },
      actual: { amount: remote.amount, currency: remote.currency },
    });
    await deps.updateMetadata(payment.id, {
      ...(payment.metadata || {}),
      ...baseMeta,
      wajubAmountMismatch: {
        expected: { amount: Number(payment.amount), currency: expectedCurrency },
        actual: { amount: remote.amount, currency: remote.currency },
        at: now,
      },
    });
    return { payment, outcome: 'amount_mismatch' };
  }

  const nextStatus = resolveNextStatus(payment.status, mapWajubPaymentStatus(remote.status));
  if (nextStatus === payment.status) {
    // Metadata-only write: avoids audit-log noise from the polling cron.
    await deps.updateMetadata(payment.id, { ...(payment.metadata || {}), ...baseMeta });
    return { payment, outcome: 'unchanged' };
  }

  if (payment.status === PaymentStatus.FAILED) {
    logger.info('Wajub reported a late success for a failed payment', {
      paymentId: payment.id,
      externalId,
    });
    baseMeta.wajubLateSuccessAfterFailure = now;
  }

  const updated = await deps.updatePaymentStatus(payment.id, nextStatus, baseMeta);
  return { payment: updated, outcome: 'updated' };
}
