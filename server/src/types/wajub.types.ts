// Wajub payment orchestration API (https://docs.wajub.com). Amounts are in
// major units (RWF has no subunits).

export interface WajubConfig {
  /** e.g. https://api.wajub.com */
  baseUrl: string;
  /** sk_test.… (sandbox) or sk.… (live). Sent raw in the Authorization header. */
  secretKey: string;
  /** whsec_… signing secret of the webhook endpoint. */
  webhookSecret: string;
  /** Previous signing secret, accepted during a rotation. */
  webhookSecretPrevious?: string;
  /** Minutes before an unpaid payment expires on Wajub's side. */
  paymentExpiryMinutes: number;
  currency: string;
}

export type WajubPaymentStatus =
  | 'pending'
  | 'processing'
  | 'partial'
  | 'succeeded'
  | 'failed'
  | 'cancelled'
  | 'expired'
  | 'refunded'
  | 'partially_refunded';

export type WajubRefundStatus = 'pending' | 'processing' | 'succeeded' | 'failed' | 'cancelled';

export type WajubChannel = 'rw.mtn' | 'rw.airtel';

export const WAJUB_REFUND_REASONS = [
  'duplicate',
  'fraudulent',
  'requested_by_customer',
  'service_not_delivered',
  'product_not_received',
  'wrong_amount',
  'network_error',
  'transaction_error',
  'customer_complaint',
  'merchant_error',
  'reconciliation',
] as const;
export type WajubRefundReason = (typeof WAJUB_REFUND_REASONS)[number];

export interface WajubTransaction {
  id: string;
  reference?: string | null;
  amount: number;
  amount_paid?: number;
  currency: string;
  status: WajubPaymentStatus;
  description?: string | null;
  channel?: string | null;
  failure_reason?: string | null;
  customer?: { id?: string; name?: string; email?: string; phone?: string };
  payment_method?: { channel?: string; account?: string };
  metadata?: Record<string, any> | null;
  receipt_url?: string | null;
  expires_at?: string | null;
  credited_at?: string | null;
  sandbox?: boolean;
  created_at?: string;
  updated_at?: string;
  [key: string]: any;
}

export interface WajubRefund {
  id: string;
  /** Payment id the refund belongs to. */
  transaction: string;
  reference?: string | null;
  amount: number;
  currency: string;
  status: WajubRefundStatus;
  reason?: WajubRefundReason | string;
  fee_amount?: number;
  payer_amount?: number;
  failure_reason?: string | Record<string, any> | null;
  created_at?: string;
  updated_at?: string;
  [key: string]: any;
}

export interface WajubBalance {
  total: number;
  available: number;
  pending: number;
  reserved: number;
  credit: number;
  currency: string;
  environment?: string;
}

export interface WajubCreatePaymentRequest {
  amount: number;
  currency: string;
  phone: string;
  name?: string;
  email?: string;
  description?: string;
  reference?: string;
  metadata?: Record<string, any>;
  expiresInMinutes?: number;
  channels?: WajubChannel[];
}

export interface WajubChargeRequest {
  channel: WajubChannel;
  /** International format, e.g. +250780000000 */
  phone: string;
}

export interface WajubCreateRefundRequest {
  payment: string;
  amount?: number;
  reason: WajubRefundReason;
  reference?: string;
  metadata?: Record<string, any>;
}

export interface WajubWebhookEvent {
  id: string;
  event: string;
  livemode?: boolean;
  created?: string;
  api_version?: string;
  data: Record<string, any>;
  [key: string]: any;
}

export interface WajubError {
  code: string;
  message: string;
  /** HTTP status when Wajub answered. */
  httpStatus?: number;
  /** Wajub's machine-readable code, e.g. insufficient_funds. */
  providerCode?: string;
  /** Payer-safe message Wajub returns on declines. */
  payerMessage?: string;
  details?: Record<string, any>;
}

export interface WajubResult<T> {
  success: boolean;
  data?: T;
  /** Wajub's human message on success, e.g. "Confirm the transaction on your phone." */
  message?: string;
  /** HTTP status of the successful answer (200 paid at once, 202 awaiting payer). */
  httpStatus?: number;
  error?: WajubError;
}
