import cron from "node-cron";
import { PaymentService } from "../services/payment.service";
import { UUID } from "../types";
import logger from "../helpers/logger.helper";

let running = false;

// Safety net for missed or failed Wajub webhooks: polls PENDING Wajub
// payments and refunds Wajub has not finalised. Runs on the cluster primary
// only (see server.ts).
export async function reconcilePendingPayments(
  paymentService: PaymentService = new PaymentService(),
): Promise<void> {
  if (running) return;
  running = true;
  try {
    const pending = await paymentService.findPendingWajubPayments();
    for (const payment of pending) {
      try {
        const { outcome, payment: updated } =
          await paymentService.refreshPaymentStatusFromProvider(payment.id as UUID, "cron");
        if (outcome === "updated") {
          logger.info("Wajub payment reconciled", {
            paymentId: payment.id,
            status: updated.status,
          });
        }
      } catch (error: any) {
        logger.error("Wajub payment reconciliation failed", {
          paymentId: payment.id,
          message: error?.message,
        });
      }
    }

    const withOpenRefunds = await paymentService.findPaymentsWithOpenRefunds();
    for (const payment of withOpenRefunds) {
      try {
        await paymentService.syncRefundsFromProvider(payment.id as UUID);
      } catch (error: any) {
        logger.error("Wajub refund reconciliation failed", {
          paymentId: payment.id,
          message: error?.message,
        });
      }
    }
  } finally {
    running = false;
  }
}

export function startPaymentReconcileCronJob(): void {
  cron.schedule("*/2 * * * *", async () => {
    try {
      await reconcilePendingPayments();
    } catch (error) {
      logger.error("Payment reconciliation cron failed:", error);
    }
  });
}
