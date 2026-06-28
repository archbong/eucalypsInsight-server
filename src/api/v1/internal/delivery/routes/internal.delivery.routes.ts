import { Router } from "express";
import { authenticate } from "@shared/middleware/authenticate";
import {
  loadOrg,
  loadOrgWithMembership,
  requireRole,
} from "@shared/middleware/org.middleware";
import { requireFeature } from "@v1/internal/feature-gates/features.middleware";
import { deliveryController } from "../delivery.controller";

const router = Router();

router.use(authenticate);

router.get("/:slug", loadOrg, deliveryController.getDeliveries);
router.get("/:slug/stats", loadOrg, deliveryController.getDeliveryStats);
router.get("/:slug/:deliveryId", loadOrg, deliveryController.getDelivery);
router.patch(
  "/:slug/:deliveryId",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN", "MEMBER"),
  deliveryController.updateDelivery,
);

export default router;
