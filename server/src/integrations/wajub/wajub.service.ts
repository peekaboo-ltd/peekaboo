import axios, { AxiosInstance, Method } from 'axios';
import logger from '../../helpers/logger.helper';
import {
  WajubBalance,
  WajubChargeRequest,
  WajubConfig,
  WajubCreatePaymentRequest,
  WajubCreateRefundRequest,
  WajubError,
  WajubRefund,
  WajubResult,
  WajubTransaction,
} from '../../types/wajub.types';
import { buildWajubConfig } from './wajub.config';

// Error codes surfaced in WajubResult.error.code. PROVIDER_UNREACHABLE means
// the request provably never reached Wajub; WAJUB_TIMEOUT means delivery is
// ambiguous (the payment may exist and must be reconciled).
export const WAJUB_TIMEOUT = 'WAJUB_TIMEOUT';
export const PROVIDER_UNREACHABLE = 'PROVIDER_UNREACHABLE';

const UNREACHABLE_ERROR_CODES = new Set([
  'ENOTFOUND',
  'EAI_AGAIN',
  'ECONNREFUSED',
  'EHOSTUNREACH',
  'ENETUNREACH',
  'EHOSTDOWN',
  'ENETDOWN',
  'CERT_HAS_EXPIRED',
  'CERT_NOT_YET_VALID',
  'DEPTH_ZERO_SELF_SIGNED_CERT',
  'SELF_SIGNED_CERT_IN_CHAIN',
  'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
  'UNABLE_TO_GET_ISSUER_CERT_LOCALLY',
  'ERR_TLS_CERT_ALTNAME_INVALID',
]);

const AMBIGUOUS_DELIVERY_ERROR_CODES = new Set(['ECONNABORTED', 'ETIMEDOUT', 'ECONNRESET', 'EPIPE']);

export function isTimeoutError(error: any): boolean {
  if (error?.response) return false;
  return (
    AMBIGUOUS_DELIVERY_ERROR_CODES.has(error?.code) ||
    Boolean(error?.message?.toLowerCase().includes('timeout'))
  );
}

export function isUnreachableError(error: any): boolean {
  if (error?.response) return false;
  if (AMBIGUOUS_DELIVERY_ERROR_CODES.has(error?.code)) return false;
  return UNREACHABLE_ERROR_CODES.has(error?.code) || UNREACHABLE_ERROR_CODES.has(error?.cause?.code);
}

export class WajubService {
  private readonly client: AxiosInstance;
  private readonly config: WajubConfig;

  constructor(config: WajubConfig = buildWajubConfig(), options: { client?: AxiosInstance } = {}) {
    this.config = config;
    this.client =
      options.client ??
      axios.create({
        baseURL: this.config.baseUrl,
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        timeout: 30000,
      });
  }

  public getConfig(): Readonly<WajubConfig> {
    return this.config;
  }

  public isConfigured(): boolean {
    return Boolean(this.config.secretKey);
  }

  /** POST /payments: records a pending payment; nobody is charged yet. */
  async createPayment(
    request: WajubCreatePaymentRequest,
    idempotencyKey: string,
  ): Promise<WajubResult<WajubTransaction>> {
    const body: Record<string, any> = {
      amount: request.amount,
      currency: request.currency || this.config.currency,
      phone: request.phone,
      ...(request.name ? { name: request.name } : {}),
      ...(request.email ? { email: request.email } : {}),
      ...(request.description ? { description: request.description.slice(0, 255) } : {}),
      ...(request.reference ? { reference: request.reference.slice(0, 128) } : {}),
      ...(request.metadata ? { metadata: request.metadata } : {}),
      expires: { in: request.expiresInMinutes ?? this.config.paymentExpiryMinutes },
      ...(request.channels?.length ? { accept: { channels: request.channels } } : {}),
    };
    const result = await this.send<{ transaction: WajubTransaction }>('POST', '/payments', body, idempotencyKey);
    return this.unwrap(result, 'transaction');
  }

  /** POST /payments/{id}: sends the operator prompt to the payer's handset. */
  async chargePayment(
    paymentId: string,
    request: WajubChargeRequest,
    idempotencyKey: string,
  ): Promise<WajubResult<WajubTransaction>> {
    const result = await this.send<{ transaction: WajubTransaction }>(
      'POST',
      `/payments/${encodeURIComponent(paymentId)}`,
      { channel: request.channel, data: { phone: request.phone } },
      idempotencyKey,
    );
    return this.unwrap(result, 'transaction');
  }

  /** GET /payments/{id}: the source of truth for a payment's outcome. */
  async getPayment(paymentId: string): Promise<WajubResult<WajubTransaction>> {
    const result = await this.send<{ transaction: WajubTransaction }>(
      'GET',
      `/payments/${encodeURIComponent(paymentId)}`,
    );
    return this.unwrap(result, 'transaction');
  }

  /** DELETE /payments/{id}: cancels a payment that has not succeeded. */
  async cancelPayment(paymentId: string): Promise<WajubResult<WajubTransaction>> {
    const result = await this.send<{ transaction: WajubTransaction }>(
      'DELETE',
      `/payments/${encodeURIComponent(paymentId)}`,
    );
    return this.unwrap(result, 'transaction');
  }

  /** POST /refunds: full refund when amount is omitted. */
  async createRefund(
    request: WajubCreateRefundRequest,
    idempotencyKey: string,
  ): Promise<WajubResult<WajubRefund>> {
    const body: Record<string, any> = {
      payment: request.payment,
      reason: request.reason,
      ...(request.amount !== undefined ? { amount: request.amount } : {}),
      ...(request.reference ? { reference: request.reference.slice(0, 255) } : {}),
      ...(request.metadata ? { metadata: request.metadata } : {}),
    };
    const result = await this.send<{ refund: WajubRefund }>('POST', '/refunds', body, idempotencyKey);
    return this.unwrap(result, 'refund');
  }

  /** GET /payments/{id}/refunds */
  async listRefunds(paymentId: string): Promise<WajubResult<WajubRefund[]>> {
    const result = await this.send<{ items: WajubRefund[] }>(
      'GET',
      `/payments/${encodeURIComponent(paymentId)}/refunds`,
    );
    return this.unwrap(result, 'items');
  }

  /** GET /balance */
  async getBalance(): Promise<WajubResult<WajubBalance>> {
    const result = await this.send<{ balance: WajubBalance }>('GET', '/balance');
    return this.unwrap(result, 'balance');
  }

  private unwrap<K extends string, T>(
    result: WajubResult<Record<K, T>>,
    key: K,
  ): WajubResult<T> {
    if (!result.success) return { ...result, data: undefined };
    const value = result.data?.[key];
    if (value === undefined || value === null) {
      return {
        success: false,
        error: { code: 'WAJUB_BAD_RESPONSE', message: `Wajub response did not include "${key}"` },
      };
    }
    return { ...result, data: value };
  }

  private async send<T>(
    method: Method,
    path: string,
    body?: Record<string, any>,
    idempotencyKey?: string,
  ): Promise<WajubResult<T>> {
    if (!this.isConfigured()) {
      return {
        success: false,
        error: { code: 'CONFIGURATION_ERROR', message: 'Wajub is not configured. Set WAJUB_SECRET_KEY.' },
      };
    }

    const headers: Record<string, string> = { Authorization: this.config.secretKey };
    if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;

    try {
      const response = await this.client.request({ method, url: path, data: body, headers });
      const payload = response.data || {};
      return {
        success: true,
        data: payload as T,
        message: typeof payload.message === 'string' ? payload.message : undefined,
        httpStatus: response.status,
      };
    } catch (error: any) {
      return { success: false, error: this.toError(method, path, error) };
    }
  }

  private toError(method: Method, path: string, error: any): WajubError {
    const route = `${method} ${path.replace(/\/(trx|rfd)_[A-Za-z0-9_]+/g, '/$1_…')}`;

    if (error?.response) {
      const status: number = error.response.status;
      const data = error.response.data || {};
      const message = String(data.message || error.message || `Wajub answered HTTP ${status}`);
      logger.error('Wajub request rejected', {
        route,
        httpStatus: status,
        providerCode: data.error_code,
        message,
      });
      return {
        code: `WAJUB_HTTP_${status}`,
        message,
        httpStatus: status,
        providerCode: data.error_code || undefined,
        payerMessage: data.payer_message || undefined,
        details: data.errors ? { errors: data.errors } : undefined,
      };
    }

    if (isUnreachableError(error)) {
      logger.error('Wajub request could not reach the provider', {
        route,
        transportErrorCode: error?.code || error?.cause?.code,
        message: error?.message,
      });
      return {
        code: PROVIDER_UNREACHABLE,
        message: 'The payment provider is temporarily unreachable. No payment was taken. Please try again shortly.',
      };
    }

    if (isTimeoutError(error)) {
      logger.error('Wajub request timed out; delivery is ambiguous', {
        route,
        transportErrorCode: error?.code,
        message: error?.message,
      });
      return {
        code: WAJUB_TIMEOUT,
        message: 'The payment provider did not respond in time. The payment status will be reconciled automatically.',
      };
    }

    logger.error('Wajub request failed', { route, message: error?.message });
    return { code: 'WAJUB_ERROR', message: String(error?.message || 'Wajub request failed.') };
  }
}
