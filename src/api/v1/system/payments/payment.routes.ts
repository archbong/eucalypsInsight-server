// src/api/v1/system/payments/payment.routes.ts
import { Router } from "express";
import { authenticate } from "@shared/middleware/authenticate";
import {
  loadOrgWithMembership,
  requireRole,
} from "@shared/middleware/org.middleware";
import { webhookRateLimiter } from "@shared/middleware/rate-limit.middleware";
import { rawBodyMiddleware } from "@shared/middleware/raw-body.middleware";
import { paymentController } from "./payment.controller";

const router = Router();

// ── Webhooks (no auth, HMAC-verified) ──────────────────────────────────────

// Legacy/default webhook — uses platform secret
router.post(
  "/webhook",
  rawBodyMiddleware,
  webhookRateLimiter,
  paymentController.handleWebhook,
);

// Provider-specific without org slug — uses platform secret
router.post(
  "/webhook/:provider",
  rawBodyMiddleware,
  webhookRateLimiter,
  paymentController.handleWebhook,
);

// Per-organization webhook — uses org's webhook secret
// POST /api/v1/system/payments/webhook/flutterwave/acme-business
// POST /api/v1/system/payments/webhook/moniepoint/archiluxe
router.post(
  "/webhook/:provider/:orgSlug",
  rawBodyMiddleware,
  webhookRateLimiter,
  paymentController.handleWebhook,
);

// ── Authenticated endpoints ────────────────────────────────────────────────

// Initialize payment for a sale
router.post(
  "/initialize",
  authenticate,
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  paymentController.initializePayment,
);

// Get org payment config
router.get(
  "/config",
  authenticate,
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  paymentController.getPaymentConfig,
);

// Save org payment config
router.put(
  "/config",
  authenticate,
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  paymentController.savePaymentConfig,
);

export default router;
