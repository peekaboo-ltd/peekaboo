import { Request, Response } from 'express';
import { PaymentService } from '../services/payment.service';
import logger from '../helpers/logger.helper';
import { buildWajubConfig } from '../integrations/wajub/wajub.config';
import { verifyWajubSignature } from '../integrations/wajub/wajub.signature';
import { WajubWebhookEvent } from '../types/wajub.types';

const paymentService = new PaymentService();
const wajubConfig = buildWajubConfig();

const header = (req: Request, name: string): string | undefined => {
  const value = req.headers[name.toLowerCase()];
  return Array.isArray(value) ? value[0] : value;
};

export const WebhookController = {
  // WAJUB EVENTS
  // Verified against the raw body (captured in app.ts) before anything is
  // read. Answers 200 right away and processes afterwards: Wajub gives 30s
  // and retries for 72h, and processing re-reads state from the API, so a
  // failure here is covered by the next delivery or the reconciliation cron.
  async wajub(req: Request, res: Response) {
    const rawBody = (req as Request & { rawBody?: Buffer }).rawBody;
    const check = verifyWajubSignature({
      rawBody,
      signatureHeaders: [header(req, 'x-wajub-signature'), header(req, 'x-wajub-signature-previous')],
      timestampHeader: header(req, 'x-wajub-timestamp'),
      secrets: [wajubConfig.webhookSecret, wajubConfig.webhookSecretPrevious],
    });
    if (!check.valid) {
      logger.error('Wajub webhook rejected', {
        reason: check.reason,
        deliveryId: header(req, 'x-wajub-delivery-id'),
      });
      return res.status(check.reason === 'no_secret' ? 503 : 401).json({ message: 'Unauthorized' });
    }

    const event = req.body as WajubWebhookEvent;
    if (!event || typeof event !== 'object' || typeof event.event !== 'string') {
      return res.status(400).json({ message: 'Malformed event' });
    }

    res.status(200).json({ received: true });

    // Log identifiers only: the payload carries payer phone numbers.
    logger.info('Wajub webhook received', {
      eventId: event.id,
      event: event.event,
      livemode: event.livemode,
      deliveryId: header(req, 'x-wajub-delivery-id'),
    });

    try {
      if (event.event.startsWith('payment.')) {
        const result = await paymentService.processWajubPaymentEvent(event);
        if (result) {
          logger.info('Wajub payment event processed', {
            eventId: event.id,
            paymentId: result.payment.id,
            status: result.payment.status,
            outcome: result.outcome,
          });
        }
      } else if (event.event.startsWith('refund.')) {
        const payment = await paymentService.processWajubRefundEvent(event);
        if (payment) {
          logger.info('Wajub refund event processed', { eventId: event.id, paymentId: payment.id });
        }
      }
    } catch (error: any) {
      logger.error('Wajub webhook processing failed; leaving it to reconciliation', {
        eventId: event.id,
        event: event.event,
        message: error?.message,
      });
    }
  },
};
