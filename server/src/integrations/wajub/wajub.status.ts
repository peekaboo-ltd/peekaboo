import { PaymentChannel } from '../../types/payment-provider.types';
import { PaymentStatus } from '../../types/payment-status.types';
import { WajubChannel, WajubPaymentStatus, WajubRefundStatus } from '../../types/wajub.types';

// Refunds don't change our payment status: a refunded payment was still paid.
// failed/cancelled/expired are mapped to FAILED, but Wajub can still move them
// to succeeded on a late operator confirmation (see paymentReconciliation).
export function mapWajubPaymentStatus(status?: string | null): PaymentStatus {
  switch ((status || '').trim().toLowerCase() as WajubPaymentStatus) {
    case 'succeeded':
    case 'refunded':
    case 'partially_refunded':
      return PaymentStatus.SUCCESSFUL;
    case 'failed':
    case 'cancelled':
    case 'expired':
      return PaymentStatus.FAILED;
    default:
      // pending, processing, partial and anything new stay PENDING; the
      // reconciliation cron keeps checking until Wajub expires the payment.
      return PaymentStatus.PENDING;
  }
}

// requested: claimed locally, Wajub call in flight or its answer was lost
// pending/processing: Wajub accepted the refund and is executing it
// succeeded/failed/cancelled: final, from Wajub
export type PaymentRefundState =
  | 'requested'
  | 'pending'
  | 'processing'
  | 'succeeded'
  | 'failed'
  | 'cancelled';

export function mapWajubRefundStatus(status?: string | null): PaymentRefundState {
  const normalized = (status || '').trim().toLowerCase() as WajubRefundStatus;
  switch (normalized) {
    case 'pending':
    case 'processing':
    case 'succeeded':
    case 'failed':
    case 'cancelled':
      return normalized;
    default:
      return 'processing';
  }
}

export function isFinalRefundState(state: PaymentRefundState): boolean {
  return state === 'succeeded' || state === 'failed' || state === 'cancelled';
}

export function toWajubChannel(channel: string | undefined | null): WajubChannel {
  return channel === PaymentChannel.AIRTEL_MONEY ? 'rw.airtel' : 'rw.mtn';
}
