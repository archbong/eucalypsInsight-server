import { Router } from "express";
import { billingController } from "./billing.controller";
import { authenticate } from "@shared/middleware/authenticate";
import {
  loadOrg,
  loadOrgWithMembership,
  requireRole,
} from "@shared/middleware/org.middleware";
import { rawBodyMiddleware } from "@shared/middleware/raw-body.middleware";

const router = Router();

// Public
router.get("/plans", billingController.getPlans);

// Webhook — must be raw body, no auth
// Use rawBodyMiddleware to capture raw body for HMAC signature verification
router.post("/webhook", rawBodyMiddleware, billingController.handleWebhook);

// Verify redirect from Flutterwave
router.get("/verify", billingController.verifyPayment);

// Org-scoped billing routes
router.use(authenticate);

// Protected plan creation (requires authentication + OWNER role)
router.post(
  "/plans",
  loadOrgWithMembership,
  requireRole("OWNER"),
  billingController.createPlan,
);

router.post(
  "/:slug/subscribe",
  loadOrgWithMembership,
  requireRole("OWNER"),
  billingController.initializePayment,
);
router.get(
  "/:slug/subscription",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  billingController.getSubscription,
);
router.delete(
  "/:slug/subscription",
  loadOrgWithMembership,
  requireRole("OWNER"),
  billingController.cancelSubscription,
);

export default router;
