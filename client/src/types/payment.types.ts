// Payment Types
export enum PaymentType {
  ORDER = 'ORDER',
}

// Payment Status (stored codes shared with the server PaymentStatus enum)
export enum PaymentStatus {
  PENDING = '03',
  SUCCESSFUL = '01',
  FAILED = '02',
}

export enum PaymentProvider {
  WAJUB = 'WAJUB',
  // Retired providers, kept so historical payments still map.
  MVEND = 'MVEND',
  PAYPACK = 'PAYPACK',
  URUBUTO = 'URUBUTO',
  KPAY = 'KPAY',
}

/** Mirrors the server's PaymentChannel (server/src/types/payment-provider.types.ts). */
export enum PaymentChannel {
  MOMO = 'MOMO',
  AIRTEL_MONEY = 'AIRTEL_MONEY',
}

export const MOBILE_MONEY_CHANNELS = [
  PaymentChannel.MOMO,
  PaymentChannel.AIRTEL_MONEY,
] as const;

export const isMobileMoneyChannel = (channel: PaymentChannel): boolean =>
  (MOBILE_MONEY_CHANNELS as readonly string[]).includes(channel);

export const PAYMENT_CHANNEL_LABELS: Record<PaymentChannel, string> = {
  [PaymentChannel.MOMO]: 'MTN Mobile Money',
  [PaymentChannel.AIRTEL_MONEY]: 'Airtel Money',
};

/** Mirrors WAJUB_REFUND_REASONS in server/src/types/wajub.types.ts. */
export const REFUND_REASONS = [
  'requested_by_customer',
  'service_not_delivered',
  'duplicate',
  'wrong_amount',
  'customer_complaint',
  'merchant_error',
  'transaction_error',
  'network_error',
  'product_not_received',
  'fraudulent',
  'reconciliation',
] as const;
export type RefundReason = (typeof REFUND_REASONS)[number];

export type PaymentRefundState =
  | 'requested'
  | 'pending'
  | 'processing'
  | 'succeeded'
  | 'failed'
  | 'cancelled';

/** Mirrors server/src/services/paymentRefund.ts (payment.metadata.refunds). */
export interface PaymentRefundRecord {
  key: string;
  wajubRefundId?: string;
  amount: number;
  reason: RefundReason;
  state: PaymentRefundState;
  requestedAt: string;
  updatedAt?: string;
  feeAmount?: number;
  failureReason?: string;
  error?: { code: string; message: string };
}

/** GET /payments/admin/balance (Wajub balance). */
export interface ProviderBalance {
  total: number;
  available: number;
  pending: number;
  reserved: number;
  currency: string;
  environment?: string;
}

/** Refund recorded by the retired MVend integration (metadata.mvendRefund). */
export interface LegacyMvendRefundRecord {
  method: 'rollback' | 'credit';
  amount: number;
  state: 'requested' | 'accepted' | 'unknown' | 'failed';
  requestedAt: string;
}

export const getPaymentRefunds = (payment?: Payment): PaymentRefundRecord[] =>
  Array.isArray(payment?.metadata?.refunds) ? payment!.metadata!.refunds! : [];

/** Amount still refundable: paid minus refunds that are not failed or cancelled. */
export const getRefundableAmount = (payment?: Payment): number => {
  if (!payment) return 0;
  const committed = getPaymentRefunds(payment)
    .filter((refund) => refund.state !== 'failed' && refund.state !== 'cancelled')
    .reduce((sum, refund) => sum + Number(refund.amount || 0), 0);
  return Math.max(0, Number(payment.amount || 0) - committed);
};

/** Matches the server's assertRefundable in server/src/services/paymentRefund.ts. */
export const canRefundPayment = (payment?: Payment): boolean =>
  Boolean(
    payment &&
      payment.provider === PaymentProvider.WAJUB &&
      payment.status === PaymentStatus.SUCCESSFUL &&
      !getPaymentRefunds(payment).some((refund) => refund.state === 'requested') &&
      getRefundableAmount(payment) > 0,
  );

// Payment Entity (matches backend Payment entity)
export interface Payment {
  // Base entity fields (from AbstractEntity)
  id: string;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;

  // Payment specific fields
  entityId: string;
  internalReferenceId: string;
  amount: number;
  currency: 'RWF' | 'USD';
  externalReferenceId: string;
  createdById: string;
  type: PaymentType;
  status: PaymentStatus;
  description: string;
  method: string;
  provider: PaymentProvider;
  paymentUrl?: string;

  // Customer fields
  customerEmail?: string;
  customerName?: string;
  customerPhone?: string;

  // Payment timestamps
  paidAt?: string;
  failedAt?: string;
  cancelledAt?: string;

  // Failure reason
  failureReason?: string;

  // Metadata
  metadata?: Record<string, unknown> & {
    refunds?: PaymentRefundRecord[];
    mvendRefund?: LegacyMvendRefundRecord;
  };

  // Relations
  createdBy?: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  };
}

export interface PublicPaymentStatus {
  id: string;
  entityId: string;
  amount: number;
  currency: 'RWF' | 'USD';
  externalReferenceId?: string;
  status: PaymentStatus;
  method: string;
  provider: PaymentProvider;
  updatedAt: string;
}
