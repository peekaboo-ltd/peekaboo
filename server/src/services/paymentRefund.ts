import {
  isFinalRefundState,
  mapWajubRefundStatus,
  PaymentRefundState,
} from '../integrations/wajub/wajub.status';
import { PaymentProvider } from '../types/payment-provider.types';
import { PaymentStatus } from '../types/payment-status.types';
import { WAJUB_REFUND_REASONS, WajubRefund, WajubRefundReason } from '../types/wajub.types';

// Refunds of Wajub payments, tracked in payments.metadata.refunds (newest
// last). The payment status stays SUCCESSFUL: the money was collected.
export interface PaymentRefundRecord {
  /** Our key. Sent to Wajub as the refund reference and idempotency key. */
  key: string;
  wajubRefundId?: string;
  amount: number;
  reason: WajubRefundReason;
  state: PaymentRefundState;
  requestedAt: string;
  requestedById?: string;
  updatedAt?: string;
  feeAmount?: number;
  failureReason?: string;
  error?: { code: string; message: string };
}

type RefundablePayment = {
  provider?: string | null;
  status: PaymentStatus;
  amount: number | string;
  externalReferenceId?: string | null;
  metadata?: Record<string, any> | null;
};

export function getRefundRecords(metadata?: Record<string, any> | null): PaymentRefundRecord[] {
  return Array.isArray(metadata?.refunds) ? (metadata!.refunds as PaymentRefundRecord[]) : [];
}

export function isRefundReason(value: unknown): value is WajubRefundReason {
  return typeof value === 'string' && (WAJUB_REFUND_REASONS as readonly string[]).includes(value);
}

/** Money already committed to refunds (anything not failed or cancelled). */
export function committedRefundAmount(records: PaymentRefundRecord[]): number {
  return records
    .filter((record) => record.state !== 'failed' && record.state !== 'cancelled')
    .reduce((sum, record) => sum + Number(record.amount || 0), 0);
}

// Returns the amount to refund, or throws an Error with a user-facing message.
export function assertRefundable(payment: RefundablePayment, requestedAmount?: number): number {
  if (payment.provider !== PaymentProvider.WAJUB) {
    throw new Error('Only Wajub payments can be refunded from here');
  }
  if (payment.status !== PaymentStatus.SUCCESSFUL) {
    throw new Error('Only successful payments can be refunded');
  }
  if (!payment.externalReferenceId) {
    throw new Error('Payment has no Wajub transaction reference');
  }

  const records = getRefundRecords(payment.metadata);
  if (records.some((record) => record.state === 'requested')) {
    throw new Error(
      'A previous refund request has not been confirmed by Wajub yet. Wait a few minutes and try again.',
    );
  }

  const remaining = Number(payment.amount) - committedRefundAmount(records);
  if (remaining <= 0) {
    throw new Error('This payment has already been fully refunded');
  }

  const amount = requestedAmount ?? remaining;
  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error('Refund amount must be a positive number');
  }
  if (!Number.isInteger(amount)) {
    throw new Error('Refund amount must be a whole number of francs');
  }
  if (amount > remaining) {
    throw new Error(`Refund amount cannot exceed the refundable amount (${remaining} RWF)`);
  }
  return amount;
}

// Merges Wajub's refund list into our records. Records are matched by Wajub
// id, or by reference (our key) for a request whose answer was lost. Refunds
// created outside Peekaboo (e.g. in Konsole) are appended so totals stay right.
export function mergeProviderRefunds(
  records: PaymentRefundRecord[],
  remote: WajubRefund[],
  now: string,
): { records: PaymentRefundRecord[]; changed: boolean } {
  let changed = false;
  const merged = records.map((record) => ({ ...record }));

  for (const refund of remote) {
    const state = mapWajubRefundStatus(refund.status);
    const failureReason = describeFailure(refund.failure_reason);
    const index = merged.findIndex(
      (record) =>
        (record.wajubRefundId && record.wajubRefundId === refund.id) ||
        (!record.wajubRefundId && refund.reference && record.key === refund.reference),
    );

    if (index === -1) {
      merged.push({
        key: refund.reference || refund.id,
        wajubRefundId: refund.id,
        amount: Number(refund.amount),
        reason: (isRefundReason(refund.reason) ? refund.reason : 'reconciliation') as WajubRefundReason,
        state,
        requestedAt: refund.created_at || now,
        updatedAt: now,
        ...(refund.fee_amount !== undefined ? { feeAmount: Number(refund.fee_amount) } : {}),
        ...(failureReason ? { failureReason } : {}),
      });
      changed = true;
      continue;
    }

    const current = merged[index];
    // A final state from Wajub is never overwritten by an older, non-final one.
    if (isFinalRefundState(current.state) && current.wajubRefundId && !isFinalRefundState(state)) {
      continue;
    }
    if (current.state !== state || current.wajubRefundId !== refund.id) {
      merged[index] = {
        ...current,
        wajubRefundId: refund.id,
        state,
        updatedAt: now,
        ...(refund.fee_amount !== undefined ? { feeAmount: Number(refund.fee_amount) } : {}),
        ...(failureReason ? { failureReason } : {}),
      };
      changed = true;
    }
  }

  return { records: merged, changed };
}

function describeFailure(reason: WajubRefund['failure_reason']): string | undefined {
  if (!reason) return undefined;
  if (typeof reason === 'string') return reason;
  return String(reason.message || reason.code || JSON.stringify(reason));
}
