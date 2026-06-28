"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const billing_controller_1 = require("./billing.controller");
const authenticate_1 = require("@shared/middleware/authenticate");
const org_middleware_1 = require("@shared/middleware/org.middleware");
const raw_body_middleware_1 = require("@shared/middleware/raw-body.middleware");
const router = (0, express_1.Router)();
// Public
router.get("/plans", billing_controller_1.billingController.getPlans);
// Webhook — must be raw body, no auth
// Use rawBodyMiddleware to capture raw body for HMAC signature verification
router.post("/webhook", raw_body_middleware_1.rawBodyMiddleware, billing_controller_1.billingController.handleWebhook);
// Verify redirect from Flutterwave
router.get("/verify", billing_controller_1.billingController.verifyPayment);
// Org-scoped billing routes
router.use(authenticate_1.authenticate);
// Protected plan creation (requires authentication + OWNER role)
router.post("/plans", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER"), billing_controller_1.billingController.createPlan);
router.post("/:slug/subscribe", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER"), billing_controller_1.billingController.initializePayment);
router.get("/:slug/subscription", org_middleware_1.loadOrgWithMembership, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), billing_controller_1.billingController.getSubscription);
router.delete("/:slug/subscription", org_middleware_1.loadOrgWithMembership, (0, org_middleware_1.requireRole)("OWNER"), billing_controller_1.billingController.cancelSubscription);
exports.default = router;
