import {
  Between,
  FindOptionsWhere,
  LessThanOrEqual,
  MoreThanOrEqual,
  Not,
  IsNull,
  Repository,
} from 'typeorm';
import { AppDataSource } from '../data-source';
import { Payment } from '../entities/payment.entity';
import {
  CreatePaymentDto,
  PublicPaymentStatusDto,
} from '../types/payment.types';
import { PaymentStatus } from '../types/payment-status.types';
import {
  PROVIDER_UNREACHABLE,
  WAJUB_TIMEOUT,
  WajubService,
} from '../integrations/wajub/wajub.service';
import { WAJUB_MIN_AMOUNT_RWF } from '../integrations/wajub/wajub.config';
import { mapWajubRefundStatus, toWajubChannel } from '../integrations/wajub/wajub.status';
import { WajubBalance, WajubRefundReason, WajubTransaction } from '../types/wajub.types';
import {
  reconcileWajubPayment,
  ReconcileOutcome,
  ReconcileSource,
} from './paymentReconciliation';
import {
  assertRefundable,
  getRefundRecords,
  mergeProviderRefunds,
  PaymentRefundRecord,
} from './paymentRefund';
import { PaymentChannel, PaymentProvider } from '../types/payment-provider.types';
import { Request } from 'express';
import {
  getPagination,
  getPagingData,
  Pagination,
} from '../helpers/pagination.helper';
import { UUID } from '../types';
import { PaymentType } from '../constants/payment.constants';
import {
  AppError,
  NotFoundError,
  ValidationError,
} from '../helpers/errors.helper';
import { LogReferenceTypes } from '../constants/logs.constants';
import { OrderActivityService } from './orderActivity.service';
import { OrderActivityStatus, OrderStatus } from '../constants/order.constants';
import { OrderActivity } from '../entities/orderActivity.entity';
import { OrderAssignmentService } from './orderAssignment.service';
import { EmailService } from '../integrations/emails/email.service';
import { Order } from '../entities/order.entity';
import { Conversation } from '../entities/conversation.entity';
import { AuditCreate, AuditUpdate } from '../decorators/auditLog.decorator';
import { AuditLogEntityTypes } from '../constants/auditLog.constants';
import {
  formatPhoneMsisdn,
  validateAndFormatPhoneNumber,
} from '../helpers/phone.helper';
import { ConversationStatus } from '../constants/conversation.constants';
import logger from '../helpers/logger.helper';
import {
  DEVELOPMENT_PAYMENT_AMOUNT_RWF,
  getPaymentMode,
  resolveChargeableAmount,
} from '../helpers/paymentMode.helper';
import { WhatsappNotificationService } from './whatsappNotification.service';
import { PendingOrderSession } from '../entities/pendingOrderSession.entity';
import { PendingOrderSessionStatus } from '../constants/pendingOrderSession.constants';

type InitiationContext = {
  provider: PaymentProvider;
  requestedMethod: string;
  customerPhone?: string;
  chargeAmount: number;
  catalogAmount: number;
  isDevPrice: boolean;
  isSimulated: boolean;
  metadata: Record<string, any>;
};

export class PaymentService {
  private readonly paymentRepository: Repository<Payment>;
  private readonly wajubService: WajubService;
  private readonly orderActivityService: OrderActivityService;
  private readonly orderAssignmentService: OrderAssignmentService;
  private readonly emailService: EmailService;
  private readonly whatsappNotificationService: WhatsappNotificationService;

  constructor() {
    this.paymentRepository = AppDataSource.getRepository(Payment);
    this.wajubService = new WajubService();
    this.orderActivityService = new OrderActivityService();
    this.orderAssignmentService = new OrderAssignmentService();
    this.emailService = new EmailService();
    this.whatsappNotificationService = new WhatsappNotificationService();
  }


  // CREATE PAYMENT
  @AuditCreate({
    entityType: AuditLogEntityTypes.PAYMENT,
  })
  async createPayment(payment: CreatePaymentDto): Promise<Payment> {
    const context = this.resolveInitiationContext(payment);

    const newPayment = await this.paymentRepository.save(
      this.buildPaymentRecord(payment, context),
    );

    if (context.isSimulated) {
      return this.completeSimulatedPayment(newPayment, payment, context);
    }

    logger.debug('Initiating provider payment payload', {
      paymentId: newPayment.id,
      entityId: payment.entityId,
      provider: context.provider,
      channelName: context.requestedMethod,
      chargeAmount: context.chargeAmount,
      catalogAmount: context.catalogAmount,
      isDevPrice: context.isDevPrice,
      isSimulated: context.isSimulated,
      phoneNumber: context.customerPhone,
      phoneNumberFormatted: formatPhoneMsisdn(context.customerPhone),
    });

    return this.initiateWajubPayment(payment, newPayment, context);
  }

  // FETCH PAYMENTS
  async fetchPayments(query: Request['query']): Promise<Pagination<Payment>> {
    const {
      page = 0,
      size = 10,
      entityId,
      type,
      status,
      startDate,
      endDate,
    } = query;

    const { take, skip } = getPagination({
      page: Number(page),
      size: Number(size),
    });

    let condition: FindOptionsWhere<Payment> | FindOptionsWhere<Payment>[] = {};

    if (entityId) {
      condition.entityId = entityId as UUID;
    }

    if (type) {
      condition.type = type as PaymentType;
    }

    if (status) {
      condition.status = status as PaymentStatus;
    }

    if (startDate) {
      condition.createdAt = MoreThanOrEqual(new Date(startDate as string));
    }

    if (endDate) {
      condition.createdAt = LessThanOrEqual(new Date(endDate as string));
    }

    const payments = await this.paymentRepository.findAndCount({
      where: condition,
      skip,
      take,
      order: {
        createdAt: 'DESC',
      },
    });

    return getPagingData({
      data: payments,
      page: Number(page),
      size: Number(size),
    });
  }

  async getPublicPaymentStatus(
    paymentId: UUID,
    entityId: UUID,
  ): Promise<PublicPaymentStatusDto> {
    const payment = await this.paymentRepository.findOne({
      where: {
        id: paymentId,
        entityId,
        type: PaymentType.ORDER,
      },
    });

    if (!payment) {
      throw new NotFoundError('Payment not found');
    }

    return {
      id: payment.id,
      entityId: payment.entityId,
      status: payment.status,
      provider: payment.provider,
      method: payment.method,
      amount: Number(payment.amount),
      currency: payment.currency,
      externalReferenceId: payment.externalReferenceId,
      updatedAt: payment.updatedAt,
    };
  }

  // UPDATE PAYMENT STATUS
  @AuditUpdate({
    entityType: AuditLogEntityTypes.PAYMENT,
    getEntityId: (args) => args[0],
  })
  async updatePaymentStatus(
    paymentId: UUID,
    status: PaymentStatus,
    metadata?: Record<string, any>,
  ): Promise<Payment> {
    const payment = await this.paymentRepository.findOne({
      where: { id: paymentId },
    });

    if (!payment) {
      throw new NotFoundError('Payment not found', {
        referenceId: paymentId,
        referenceType: LogReferenceTypes.PAYMENT,
      });
    }

    // ORDER
    const order: Order | null = await AppDataSource.getRepository(
      Order,
    ).findOne({
      where: { id: payment?.entityId },
    });

    const previousStatus = payment.status;
    const existingMetadata = payment.metadata || {};
    const paidAfterWhatsappSessionExpired =
      status === PaymentStatus.SUCCESSFUL &&
      (await this.isWhatsappSessionExpired(existingMetadata));

    payment.status = status as PaymentStatus;
    payment.metadata = {
      ...existingMetadata,
      ...(metadata || {}),
      ...(paidAfterWhatsappSessionExpired
        ? { paidAfterWhatsappSessionExpired: true }
        : {}),
    };
    await this.paymentRepository.update(payment?.id as UUID, payment);

    const latestOrder = status === PaymentStatus.SUCCESSFUL
      ? await AppDataSource.getRepository(Order).findOne({
          where: { id: payment.entityId },
        })
      : order;

    if (
      status === PaymentStatus.SUCCESSFUL &&
      previousStatus !== PaymentStatus.SUCCESSFUL &&
      latestOrder?.status === OrderStatus.CANCELLED
    ) {
      payment.metadata = {
        ...(payment.metadata || {}),
        lateSuccessfulPaymentRequiresManualReconciliation: true,
        lateSuccessfulPaymentRecordedAt: new Date().toISOString(),
      };
      await this.paymentRepository.update(payment.id, { metadata: payment.metadata });
      this.whatsappNotificationService.notifyLatePayment(payment).catch((error) =>
        logger.error('Failed to notify payer about late payment', error),
      );
      return payment;
    }

    if (paidAfterWhatsappSessionExpired && existingMetadata.conversationId) {
      await AppDataSource.getRepository(Conversation).update(
        { id: existingMetadata.conversationId as UUID },
        { status: ConversationStatus.ACTIVE },
      );
    }

    if (
      status === PaymentStatus.SUCCESSFUL &&
      previousStatus !== PaymentStatus.SUCCESSFUL
    ) {
      const whatsappSessionId = payment.metadata?.whatsappBookingSessionId as UUID | undefined;
      if (whatsappSessionId) {
        await AppDataSource.getRepository(PendingOrderSession).update(
          { id: whatsappSessionId },
          { status: PendingOrderSessionStatus.PAID },
        );
      }
      const existingPaidActivity = await AppDataSource.getRepository(
        OrderActivity,
      ).findOne({
        where: {
          orderId: payment.entityId,
          status: OrderActivityStatus.PAID,
        },
      });

      if (!existingPaidActivity) {
        await this.orderActivityService.createOrderActivity({
          orderId: payment?.entityId,
          status: OrderActivityStatus.PAID,
          notes: payment?.externalReferenceId ?? undefined,
          createdById: payment?.createdById ?? undefined,
        });
        await this.orderAssignmentService.handleOrderAssignment({
          orderId: payment?.entityId as UUID,
        });
      }
      this.whatsappNotificationService.notifyOrderPaid(payment).catch((error) =>
        logger.error('Failed to send WhatsApp paid notification', error),
      );
    }

    if (
      status === PaymentStatus?.FAILED &&
      previousStatus !== PaymentStatus.FAILED &&
      payment?.customerEmail
    ) {
      // Send payment failed email (non-blocking)
      this.emailService
        .sendPaymentFailedEmail({
          customerName: payment?.customerName || '',
          customerEmail: payment?.customerEmail,
          orderReference: order?.referenceId || (payment?.entityId as string),
          amount: Number(payment?.amount),
          currency: 'RWF',
        })
        .catch((error: any) => {
          logger.error('Failed to send payment failed email', {
            paymentId: payment?.id,
            customerEmail: payment?.customerEmail,
            message: error?.message,
          });
        });
    }

    return payment;
  }

  // WAJUB WEBHOOK (signature already verified by the controller).
  // The event only says which payment changed; the outcome is always re-read
  // from GET /payments/{id}, so duplicate or out-of-order deliveries are
  // harmless.
  async processWajubPaymentEvent(event: {
    id: string;
    event: string;
    data: Record<string, any>;
  }): Promise<{ payment: Payment; outcome: ReconcileOutcome } | undefined> {
    const externalId = typeof event.data?.id === 'string' ? event.data.id : undefined;
    if (!externalId) {
      logger.warning('Wajub payment event without a payment id', { eventId: event.id, event: event.event });
      return undefined;
    }

    const payment = await this.findWajubPayment(externalId);
    if (!payment) {
      // Payments created outside Peekaboo (Konsole, payment links) land here.
      logger.info('Wajub event for an unknown payment, ignoring', {
        eventId: event.id,
        event: event.event,
        externalId,
      });
      return undefined;
    }

    return this.reconcileWajub(payment, 'webhook', event.id);
  }

  async processWajubRefundEvent(event: {
    id: string;
    event: string;
    data: Record<string, any>;
  }): Promise<Payment | undefined> {
    const externalId = typeof event.data?.transaction === 'string' ? event.data.transaction : undefined;
    if (!externalId) {
      logger.warning('Wajub refund event without a payment id', { eventId: event.id, event: event.event });
      return undefined;
    }
    const payment = await this.findWajubPayment(externalId);
    if (!payment) {
      logger.info('Wajub refund event for an unknown payment, ignoring', { eventId: event.id, externalId });
      return undefined;
    }
    return this.syncRefundsFromProvider(payment.id as UUID);
  }

  // Re-checks a payment against Wajub. Used by the reconciliation cron and
  // available for manual refreshes.
  async refreshPaymentStatusFromProvider(
    paymentId: UUID,
    source: ReconcileSource = 'manual',
  ): Promise<{ payment: Payment; outcome: ReconcileOutcome }> {
    const payment = await this.paymentRepository.findOne({ where: { id: paymentId } });
    if (!payment) {
      throw new NotFoundError('Payment not found', {
        referenceId: paymentId,
        referenceType: LogReferenceTypes.PAYMENT,
      });
    }
    if (payment.provider !== PaymentProvider.WAJUB) {
      throw new ValidationError('Provider status refresh is only supported for Wajub payments');
    }
    return this.reconcileWajub(payment, source);
  }

  // PENDING Wajub payments old enough that a webhook should have arrived.
  // Wajub expires unpaid payments after WAJUB_PAYMENT_EXPIRY_MINUTES, so a
  // payment polled past that point resolves to FAILED; the upper bound only
  // stops the cron from retrying lookups that keep erroring forever.
  async findPendingWajubPayments(options: {
    minAgeMs?: number;
    maxAgeMs?: number;
    limit?: number;
  } = {}): Promise<Payment[]> {
    const expiryMs = this.wajubService.getConfig().paymentExpiryMinutes * 60_000;
    const {
      minAgeMs = 60_000,
      maxAgeMs = expiryMs + 24 * 60 * 60_000,
      limit = 50,
    } = options;
    const now = Date.now();
    return this.paymentRepository.find({
      where: {
        provider: PaymentProvider.WAJUB,
        status: PaymentStatus.PENDING,
        externalReferenceId: Not(IsNull()),
        createdAt: Between(new Date(now - maxAgeMs), new Date(now - minAgeMs)),
      },
      order: { createdAt: 'ASC' },
      take: limit,
    });
  }

  // SUCCESSFUL Wajub payments with a refund Wajub has not finalised yet.
  async findPaymentsWithOpenRefunds(limit = 50): Promise<Payment[]> {
    return this.paymentRepository
      .createQueryBuilder('payment')
      .where('payment.provider = :provider', { provider: PaymentProvider.WAJUB })
      .andWhere(
        `EXISTS (SELECT 1 FROM jsonb_array_elements(COALESCE(payment.metadata->'refunds', '[]'::jsonb)) AS r
          WHERE r->>'state' IN ('requested', 'pending', 'processing'))`,
      )
      .orderBy('payment.updatedAt', 'ASC')
      .take(limit)
      .getMany();
  }

  private findWajubPayment(externalId: string): Promise<Payment | null> {
    return this.paymentRepository.findOne({
      where: { externalReferenceId: externalId, provider: PaymentProvider.WAJUB },
    });
  }

  private reconcileWajub(
    payment: Payment,
    source: ReconcileSource,
    eventId?: string,
    transaction?: WajubTransaction,
  ): Promise<{ payment: Payment; outcome: ReconcileOutcome }> {
    return reconcileWajubPayment(
      payment,
      {
        getPayment: (externalId) => this.wajubService.getPayment(externalId),
        updatePaymentStatus: (id, status, metadata) =>
          this.updatePaymentStatus(id as UUID, status, metadata),
        updateMetadata: async (id, metadata) => {
          await this.paymentRepository.update(id as UUID, { metadata });
        },
      },
      { source, eventId, transaction },
    );
  }

  private resolveInitiationContext(payment: CreatePaymentDto): InitiationContext {
    const mode = getPaymentMode();
    const isSimulated = mode === 'simulate';
    const provider = PaymentProvider.WAJUB;
    const providerMinimum = WAJUB_MIN_AMOUNT_RWF;
    const requestedMethod =
      payment.channelName || payment.method || payment.metadata?.channelName || PaymentChannel.MOMO;

    if (
      !Object.values(PaymentChannel).includes(requestedMethod as PaymentChannel)
    ) {
      throw new ValidationError(
        'Unsupported payment channel. Choose MTN Mobile Money or Airtel Money.',
      );
    }

    const phoneValidation = payment.customerPhone
      ? validateAndFormatPhoneNumber(payment.customerPhone)
      : undefined;
    const customerPhone = phoneValidation?.e164;

    if (!isSimulated && !customerPhone) {
      throw new ValidationError('A valid payer phone number is required');
    }

    if (!isSimulated && phoneValidation?.type !== 'MOBILE') {
      throw new ValidationError(
        'A valid Rwandan mobile number is required for mobile money',
      );
    }

    const { chargeAmount, isDevPrice, catalogAmount, isSimulated: simulated } =
      resolveChargeableAmount(Number(payment.amount));

    // Wajub refuses amounts below its minimum. Reject up front (before any
    // record is saved) rather than charging a different amount or marking an
    // unpaid order as paid.
    if (!simulated && chargeAmount < providerMinimum) {
      logger.info('Charge below provider minimum rejected', {
        entityId: payment.entityId,
        provider,
        chargeAmount,
        minimum: providerMinimum,
      });
      throw new ValidationError(
        `Mobile money payments must be at least ${providerMinimum} RWF.`,
      );
    }

    const metadata: Record<string, any> = {
      ...(payment.metadata || {}),
      paymentMode: mode,
      ...(isDevPrice
        ? {
            developmentPricing: true,
            catalogAmount,
            chargedAmount: DEVELOPMENT_PAYMENT_AMOUNT_RWF,
          }
        : {}),
      ...(simulated
        ? {
            simulated: true,
            catalogAmount,
          }
        : {}),
    };

    if (isDevPrice) {
      logger.info('Dev price applied to payment', {
        entityId: payment.entityId,
        catalogAmount,
        chargeAmount,
      });
    }

    return {
      provider,
      requestedMethod,
      customerPhone,
      chargeAmount,
      catalogAmount,
      isDevPrice,
      isSimulated: simulated,
      metadata,
    };
  }

  private buildPaymentRecord(
    payment: CreatePaymentDto,
    context: InitiationContext,
  ): Partial<Payment> {
    return {
      idempotencyKey: payment.idempotencyKey,
      entityId: payment.entityId,
      amount: context.chargeAmount,
      externalReferenceId: undefined,
      internalReferenceId: payment?.entityId,
      status: PaymentStatus.PENDING,
      customerEmail: payment?.customerEmail,
      customerName: payment?.customerName,
      customerPhone: context.customerPhone,
      currency: payment.currency,
      type: payment.type,
      description: payment.description || '',
      createdById: payment.createdById,
      provider: context.provider,
      method: context.requestedMethod,
      metadata: context.metadata,
    };
  }

  private async completeSimulatedPayment(
    newPayment: Payment,
    payment: CreatePaymentDto,
    context: InitiationContext,
  ): Promise<Payment> {
    const paymentUrl = this.getPaymentPendingUrl(payment.entityId, newPayment.id);
    const externalReferenceId = `sim_${newPayment.id}`;

    newPayment.externalReferenceId = externalReferenceId;
    newPayment.paymentUrl = paymentUrl;
    newPayment.metadata = {
      ...(newPayment.metadata || {}),
      simulated: true,
      catalogAmount: context.catalogAmount,
      paymentUrl,
      paymentMode: 'simulate',
    };

    await this.paymentRepository.update(newPayment.id, {
      externalReferenceId,
      metadata: newPayment.metadata,
    });

    logger.info('Simulated payment completed', {
      paymentId: newPayment.id,
      entityId: payment.entityId,
      catalogAmount: context.catalogAmount,
    });

    const updated = await this.updatePaymentStatus(
      newPayment.id as UUID,
      PaymentStatus.SUCCESSFUL,
      newPayment.metadata,
    );

    updated.paymentUrl = paymentUrl;
    updated.externalReferenceId = externalReferenceId;
    this.sendPaymentInitiatedEmail(payment, context.chargeAmount);
    return updated;
  }

  // Wajub Direct API: create the payment, then charge it on the payer's
  // operator. Both calls carry idempotency keys derived from our payment id,
  // so a retried request can never create or charge twice.
  private async initiateWajubPayment(
    payment: CreatePaymentDto,
    newPayment: Payment,
    context: InitiationContext,
  ): Promise<Payment> {
    const msisdn = formatPhoneMsisdn(context.customerPhone);
    if (!msisdn) {
      await this.markInitiationFailed(newPayment, {
        code: 'INVALID_PHONE',
        message: 'A valid Rwandan mobile number is required for mobile money',
      });
      throw new ValidationError('A valid Rwandan mobile number is required for mobile money');
    }
    const phone = `+${msisdn}`;
    const channel = toWajubChannel(context.requestedMethod);

    const created = await this.wajubService.createPayment(
      {
        amount: context.chargeAmount,
        currency: payment.currency || 'RWF',
        phone,
        name: payment.customerName || undefined,
        email: payment.customerEmail || undefined,
        description: payment.description || `Peekaboo order ${payment.entityId}`,
        reference: newPayment.id,
        metadata: {
          paymentId: newPayment.id,
          entityId: payment.entityId,
          type: payment.type,
        },
        channels: [channel],
      },
      `pay:${newPayment.id}:create`,
    );

    if (!created.success || !created.data) {
      // Creating a Wajub payment never charges anyone, so failing here is
      // always safe, even after a timeout.
      await this.markInitiationFailed(newPayment, created.error);
      throw this.initiationError(created.error);
    }

    const externalId = created.data.id;
    newPayment.externalReferenceId = externalId;
    newPayment.metadata = {
      ...(newPayment.metadata || {}),
      wajubPaymentId: externalId,
      wajubChannel: channel,
      wajubSandbox: Boolean(created.data.sandbox),
      ...(created.data.expires_at ? { wajubExpiresAt: created.data.expires_at } : {}),
    };
    await this.paymentRepository.update(newPayment.id, {
      externalReferenceId: externalId,
      metadata: newPayment.metadata,
    });

    const charge = await this.wajubService.chargePayment(
      externalId,
      { channel, phone },
      `pay:${newPayment.id}:charge`,
    );

    logger.debug('Wajub charge result', {
      paymentId: newPayment.id,
      externalId,
      channel,
      success: charge.success,
      httpStatus: charge.httpStatus ?? charge.error?.httpStatus,
      status: charge.data?.status,
      errorCode: charge.error?.code,
      providerCode: charge.error?.providerCode,
    });

    if (charge.success && charge.data) {
      newPayment.metadata = {
        ...(newPayment.metadata || {}),
        wajubLastStatus: charge.data.status,
        providerMessage: charge.message,
      };
      await this.paymentRepository.update(newPayment.id, { metadata: newPayment.metadata });
      this.sendPaymentInitiatedEmail(payment, context.chargeAmount);

      // 200 means paid at once; settle it now instead of waiting for the webhook.
      if (charge.data.status !== 'pending' && charge.data.status !== 'processing') {
        const { payment: reconciled } = await this.reconcileWajub(
          newPayment,
          'initiation',
          undefined,
          charge.data,
        );
        return reconciled;
      }
      return newPayment;
    }

    const error = charge.error;
    // Ambiguous: the prompt may have reached the payer. Keep it PENDING; the
    // webhook or the reconciliation cron settles it.
    if (error?.code === WAJUB_TIMEOUT || error?.httpStatus === 409) {
      newPayment.metadata = { ...(newPayment.metadata || {}), initiationError: error };
      await this.paymentRepository.update(newPayment.id, { metadata: newPayment.metadata });
      logger.info('Wajub charge outcome unknown, leaving payment pending', {
        paymentId: newPayment.id,
        externalId,
        errorCode: error?.code,
      });
      return newPayment;
    }

    // Definite refusal (declined, wrong network, outage before delivery).
    // Cancel on Wajub so the abandoned payment can never be charged later.
    await this.markInitiationFailed(newPayment, error);
    this.wajubService.cancelPayment(externalId).catch((cancelError) =>
      logger.error('Failed to cancel refused Wajub payment', {
        paymentId: newPayment.id,
        externalId,
        message: cancelError?.message,
      }),
    );
    throw this.initiationError(error);
  }

  private async markInitiationFailed(
    newPayment: Payment,
    error: Record<string, any> | undefined,
  ): Promise<void> {
    newPayment.status = PaymentStatus.FAILED;
    newPayment.metadata = {
      ...(newPayment.metadata || {}),
      initiationError: error,
      ...(error?.providerCode ? { wajubFailureCode: error.providerCode } : {}),
    };
    await this.paymentRepository.update(newPayment.id, {
      status: newPayment.status,
      metadata: newPayment.metadata,
    });
  }

  // An unreachable provider is an outage, not a bad request: 503 keeps it out
  // of the client-error bucket and tells callers to retry later.
  private initiationError(error: { code?: string; message?: string } | undefined): Error {
    const message = error?.message || 'Payment could not be initiated. Please try again.';
    return error?.code === PROVIDER_UNREACHABLE || error?.code === WAJUB_TIMEOUT
      ? new AppError(message, 503)
      : new ValidationError(message);
  }

  private sendPaymentInitiatedEmail(
    payment: CreatePaymentDto,
    chargeAmount: number,
  ): void {
    if (!payment.customerEmail) return;

    this.emailService
      .sendPaymentInitiatedEmail({
        customerName: payment.customerName || '',
        customerEmail: payment.customerEmail,
        orderReference: payment.entityId as string,
        amount: chargeAmount,
        currency: payment.currency || 'RWF',
      })
      .catch((error: any) => {
        logger.error('Failed to send payment initiated email', {
          entityId: payment.entityId,
          customerEmail: payment.customerEmail,
          message: error?.message,
        });
      });
  }

  private async isWhatsappSessionExpired(
    metadata: Record<string, any>,
  ): Promise<boolean> {
    if (metadata.localSessionExpiredAt) return true;

    if (metadata.paymentSessionExpiresAt) {
      return new Date(metadata.paymentSessionExpiresAt).getTime() <= Date.now();
    }

    if (metadata.conversationId) {
      const conversation = await AppDataSource.getRepository(Conversation).findOne({
        where: { id: metadata.conversationId as UUID },
      });

      return conversation?.status === ConversationStatus.EXPIRED;
    }

    return false;
  }

  private getPaymentPendingUrl(orderId: UUID, paymentId: UUID): string {
    const baseUrl = this.normalizeBaseUrl(process.env.FRONTEND_URL);

    if (baseUrl) {
      return `${baseUrl}/p/orders/${orderId}/payment-pending?paymentId=${paymentId}`;
    }

    return `https://peekaboo.co.rw/p/orders/${orderId}/payment-pending?paymentId=${paymentId}`;
  }

  private normalizeBaseUrl(url?: string): string {
    return (url || '').trim().replace(/\/+$/, '');
  }

  // ADMIN: FETCH PAYMENTS WITH COMPREHENSIVE FILTERS
  async fetchAdminPayments(
    query: Request['query'],
  ): Promise<Pagination<Payment>> {
    const {
      page = 0,
      size = 10,
      status,
      currency,
      method,
      startDate,
      endDate,
      minAmount,
      maxAmount,
      searchKey,
    } = query;

    const { take, skip } = getPagination({
      page: Number(page),
      size: Number(size),
    });

    const queryBuilder = this.paymentRepository
      .createQueryBuilder('payment')
      .leftJoinAndSelect('payment.createdBy', 'createdBy')
      .orderBy('payment.createdAt', 'DESC');

    if (status) {
      queryBuilder.andWhere('payment.status = :status', { status });
    }

    if (currency) {
      queryBuilder.andWhere('payment.currency = :currency', { currency });
    }

    if (method) {
      queryBuilder.andWhere('payment.method = :method', { method });
    }

    if (startDate && endDate) {
      queryBuilder.andWhere(
        'payment.createdAt BETWEEN :startDate AND :endDate',
        {
          startDate: new Date(startDate as string),
          endDate: new Date(endDate as string),
        },
      );
    } else if (startDate) {
      queryBuilder.andWhere('payment.createdAt >= :startDate', {
        startDate: new Date(startDate as string),
      });
    } else if (endDate) {
      queryBuilder.andWhere('payment.createdAt <= :endDate', {
        endDate: new Date(endDate as string),
      });
    }

    if (minAmount) {
      queryBuilder.andWhere('payment.amount >= :minAmount', {
        minAmount: Number(minAmount),
      });
    }

    if (maxAmount) {
      queryBuilder.andWhere('payment.amount <= :maxAmount', {
        maxAmount: Number(maxAmount),
      });
    }

    if (searchKey) {
      queryBuilder.andWhere(
        '(payment.externalReferenceId ILIKE :searchKey OR payment.internalReferenceId ILIKE :searchKey OR payment.customerEmail ILIKE :searchKey OR payment.customerName ILIKE :searchKey OR payment.customerPhone ILIKE :searchKey)',
        { searchKey: `%${searchKey}%` },
      );
    }

    const [rows, totalCount] = await queryBuilder
      .skip(skip)
      .take(take)
      .getManyAndCount();

    return {
      rows,
      totalCount,
      totalPages: Math.ceil(totalCount / Number(size)),
      currentPage: Number(page) + 1,
    };
  }

  // GET PAYMENT BY ID
  async getPaymentById(id: UUID): Promise<Payment> {
    const payment = await this.paymentRepository.findOne({
      where: { id },
      select: {
        createdBy: true,
      },
      relations: {
        createdBy: true,
      },
    });

    if (!payment) {
      throw new NotFoundError('Payment not found', {
        referenceId: id,
        referenceType: LogReferenceTypes.PAYMENT,
      });
    }

    return payment;
  }

  // ADMIN: GET PAYMENT STATS
  async getPaymentStats(query: Request['query']): Promise<{
    totalRevenue: number;
    totalPayments: number;
    pendingCount: number;
    successfulCount: number;
    failedCount: number;
    pendingAmount: number;
    successfulAmount: number;
    failedAmount: number;
  }> {
    const { startDate, endDate, currency } = query;

    const queryBuilder = this.paymentRepository
      .createQueryBuilder('payment');

    if (startDate && endDate) {
      queryBuilder.andWhere(
        'payment.createdAt BETWEEN :startDate AND :endDate',
        {
          startDate: new Date(startDate as string),
          endDate: new Date(endDate as string),
        },
      );
    } else if (startDate) {
      queryBuilder.andWhere('payment.createdAt >= :startDate', {
        startDate: new Date(startDate as string),
      });
    } else if (endDate) {
      queryBuilder.andWhere('payment.createdAt <= :endDate', {
        endDate: new Date(endDate as string),
      });
    }

    if (currency) {
      queryBuilder.andWhere('payment.currency = :currency', { currency });
    }

    const stats = await queryBuilder
      .select([
        'COUNT(*)::int AS "totalPayments"',
        'COALESCE(SUM(payment.amount), 0)::numeric AS "totalRevenue"',
        'COUNT(*) FILTER (WHERE payment.status = :pending)::int AS "pendingCount"',
        'COUNT(*) FILTER (WHERE payment.status = :successful)::int AS "successfulCount"',
        'COUNT(*) FILTER (WHERE payment.status = :failed)::int AS "failedCount"',
        'COALESCE(SUM(payment.amount) FILTER (WHERE payment.status = :pending), 0)::numeric AS "pendingAmount"',
        'COALESCE(SUM(payment.amount) FILTER (WHERE payment.status = :successful), 0)::numeric AS "successfulAmount"',
        'COALESCE(SUM(payment.amount) FILTER (WHERE payment.status = :failed), 0)::numeric AS "failedAmount"',
      ])
      .setParameters({
        pending: PaymentStatus.PENDING,
        successful: PaymentStatus.SUCCESSFUL,
        failed: PaymentStatus.FAILED,
      })
      .getRawOne();

    return {
      totalRevenue: Number(stats?.totalRevenue || 0),
      totalPayments: Number(stats?.totalPayments || 0),
      pendingCount: Number(stats?.pendingCount || 0),
      successfulCount: Number(stats?.successfulCount || 0),
      failedCount: Number(stats?.failedCount || 0),
      pendingAmount: Number(stats?.pendingAmount || 0),
      successfulAmount: Number(stats?.successfulAmount || 0),
      failedAmount: Number(stats?.failedAmount || 0),
    };
  }

  // ADMIN: UPDATE PAYMENT STATUS (manual)
  async adminUpdatePaymentStatus(
    paymentId: UUID,
    status: PaymentStatus,
  ): Promise<Payment> {
    return this.updatePaymentStatus(paymentId, status);
  }

  // ADMIN: REFUND A WAJUB PAYMENT (full, or partial up to what is left)
  // The refund is claimed under a row lock before Wajub is called, so a
  // double submit can never send two refunds; the claim key doubles as the
  // Wajub idempotency key and refund reference. The payment status stays
  // SUCCESSFUL; refunds are tracked in metadata.refunds.
  @AuditUpdate({
    entityType: AuditLogEntityTypes.PAYMENT,
    getEntityId: (args) => args[0],
  })
  async refundPayment(
    paymentId: UUID,
    options: { amount?: number; reason: WajubRefundReason; requestedById?: UUID },
  ): Promise<Payment> {
    const { payment, record } = await AppDataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Payment);
      const locked = await repository.findOne({
        where: { id: paymentId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!locked) {
        throw new NotFoundError('Payment not found', {
          referenceId: paymentId,
          referenceType: LogReferenceTypes.PAYMENT,
        });
      }

      let amount: number;
      try {
        amount = assertRefundable(locked, options.amount);
      } catch (error: any) {
        throw new ValidationError(error.message);
      }

      const records = getRefundRecords(locked.metadata);
      const claim: PaymentRefundRecord = {
        key: `refund:${locked.id}:${records.length + 1}`,
        amount,
        reason: options.reason,
        state: 'requested',
        requestedAt: new Date().toISOString(),
        requestedById: options.requestedById,
      };
      locked.metadata = { ...(locked.metadata || {}), refunds: [...records, claim] };
      await repository.update(locked.id, { metadata: locked.metadata });
      return { payment: locked, record: claim };
    });

    const result = await this.wajubService.createRefund(
      {
        payment: payment.externalReferenceId as string,
        amount: record.amount,
        reason: record.reason,
        reference: record.key,
        metadata: { paymentId: payment.id },
      },
      record.key,
    );

    let patch: Partial<PaymentRefundRecord>;
    if (result.success && result.data) {
      patch = {
        wajubRefundId: result.data.id,
        state: mapWajubRefundStatus(result.data.status),
        ...(result.data.fee_amount !== undefined ? { feeAmount: Number(result.data.fee_amount) } : {}),
      };
    } else if (result.error?.code === WAJUB_TIMEOUT) {
      // Outcome unknown: stays 'requested'; the cron finds it by reference.
      patch = { error: { code: result.error.code, message: result.error.message } };
    } else {
      patch = {
        state: 'failed',
        error: {
          code: result.error?.code || 'WAJUB_ERROR',
          message: result.error?.message || 'Wajub rejected the refund',
        },
      };
    }

    const updated = await this.updateRefundRecords(payment.id as UUID, (records) =>
      records.map((existing) =>
        existing.key === record.key
          ? { ...existing, ...patch, updatedAt: new Date().toISOString() }
          : existing,
      ),
    );

    logger.info('Wajub refund requested', {
      paymentId: payment.id,
      key: record.key,
      amount: record.amount,
      state: patch.state ?? record.state,
      wajubRefundId: patch.wajubRefundId,
    });

    if (patch.state === 'failed') {
      throw new ValidationError(patch.error?.message || 'Wajub rejected the refund');
    }
    return updated;
  }

  // Pulls the payment's refunds from Wajub and merges them into metadata.
  // Called from refund.* webhooks and the reconciliation cron.
  async syncRefundsFromProvider(paymentId: UUID): Promise<Payment> {
    const payment = await this.paymentRepository.findOne({ where: { id: paymentId } });
    if (!payment) {
      throw new NotFoundError('Payment not found', {
        referenceId: paymentId,
        referenceType: LogReferenceTypes.PAYMENT,
      });
    }
    if (payment.provider !== PaymentProvider.WAJUB || !payment.externalReferenceId) {
      return payment;
    }

    const remote = await this.wajubService.listRefunds(payment.externalReferenceId);
    if (!remote.success || !remote.data) {
      logger.error('Wajub refund lookup failed', { paymentId, error: remote.error });
      return payment;
    }

    const now = new Date();
    return this.updateRefundRecords(paymentId, (records) => {
      const { records: merged } = mergeProviderRefunds(records, remote.data!, now.toISOString());
      // A claim Wajub still doesn't know after 15 minutes never reached it
      // (its create call failed in transit); release it so admins can retry.
      const cutoff = now.getTime() - 15 * 60_000;
      return merged.map((record) =>
        record.state === 'requested' && !record.wajubRefundId && Date.parse(record.requestedAt) < cutoff
          ? {
              ...record,
              state: 'failed' as const,
              updatedAt: now.toISOString(),
              error: { code: 'WAJUB_REFUND_NOT_FOUND', message: 'Wajub has no record of this refund request' },
            }
          : record,
      );
    });
  }

  private async updateRefundRecords(
    paymentId: UUID,
    update: (records: PaymentRefundRecord[]) => PaymentRefundRecord[],
  ): Promise<Payment> {
    return AppDataSource.transaction(async (manager) => {
      const repository = manager.getRepository(Payment);
      const locked = await repository.findOne({
        where: { id: paymentId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!locked) {
        throw new NotFoundError('Payment not found', {
          referenceId: paymentId,
          referenceType: LogReferenceTypes.PAYMENT,
        });
      }
      const before = getRefundRecords(locked.metadata);
      const after = update(before);
      if (JSON.stringify(before) !== JSON.stringify(after)) {
        locked.metadata = { ...(locked.metadata || {}), refunds: after };
        await repository.update(locked.id, { metadata: locked.metadata });
      }
      return locked;
    });
  }

  // ADMIN: WAJUB BALANCE
  async getProviderBalance(): Promise<WajubBalance> {
    const result = await this.wajubService.getBalance();
    if (!result.success || !result.data) {
      throw new AppError(result.error?.message || 'Could not fetch the Wajub balance', 502);
    }
    return result.data;
  }

  // ADMIN: EXPORT PAYMENTS (returns all matching payments without pagination)
  async exportPayments(
    query: Request['query'],
  ): Promise<Payment[]> {
    const {
      status,
      currency,
      method,
      startDate,
      endDate,
      minAmount,
      maxAmount,
      searchKey,
    } = query;

    const queryBuilder = this.paymentRepository
      .createQueryBuilder('payment')
      .leftJoinAndSelect('payment.createdBy', 'createdBy')
      .orderBy('payment.createdAt', 'DESC');

    if (status) {
      queryBuilder.andWhere('payment.status = :status', { status });
    }

    if (currency) {
      queryBuilder.andWhere('payment.currency = :currency', { currency });
    }

    if (method) {
      queryBuilder.andWhere('payment.method = :method', { method });
    }

    if (startDate && endDate) {
      queryBuilder.andWhere(
        'payment.createdAt BETWEEN :startDate AND :endDate',
        {
          startDate: new Date(startDate as string),
          endDate: new Date(endDate as string),
        },
      );
    } else if (startDate) {
      queryBuilder.andWhere('payment.createdAt >= :startDate', {
        startDate: new Date(startDate as string),
      });
    } else if (endDate) {
      queryBuilder.andWhere('payment.createdAt <= :endDate', {
        endDate: new Date(endDate as string),
      });
    }

    if (minAmount) {
      queryBuilder.andWhere('payment.amount >= :minAmount', {
        minAmount: Number(minAmount),
      });
    }

    if (maxAmount) {
      queryBuilder.andWhere('payment.amount <= :maxAmount', {
        maxAmount: Number(maxAmount),
      });
    }

    if (searchKey) {
      queryBuilder.andWhere(
        '(payment.externalReferenceId ILIKE :searchKey OR payment.internalReferenceId ILIKE :searchKey OR payment.customerEmail ILIKE :searchKey OR payment.customerName ILIKE :searchKey OR payment.customerPhone ILIKE :searchKey)',
        { searchKey: `%${searchKey}%` },
      );
    }

    return queryBuilder.getMany();
  }
}
