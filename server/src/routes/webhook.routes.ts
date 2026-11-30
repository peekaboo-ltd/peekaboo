import { Router } from "express";
import { WebhookController } from "../controllers/webhook.controller";

const router = Router();

// Wajub payment and refund events, signed with WAJUB_WEBHOOK_SECRET.
router.post('/wajub', WebhookController.wajub);

export default router;
