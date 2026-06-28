import { Router } from "express";
import { authenticate } from "@shared/middleware/authenticate";
import {
  loadOrg,
  loadOrgWithMembership,
  requireRole,
} from "@shared/middleware/org.middleware";
import { requireFeature } from "@v1/internal/feature-gates/features.middleware";
import { inventoryController } from "../inventory.controller";

const router = Router();

router.use(authenticate);

router.get(
  "/:slug",
  loadOrg,
  requireFeature("inventory"),
  inventoryController.getInventory,
);

router.post(
  "/:slug/movement",
  loadOrgWithMembership,
  requireFeature("inventory"),
  requireRole("OWNER", "ADMIN"),
  inventoryController.recordMovement,
);
router.post(
  "/:slug/transfer",
  loadOrgWithMembership,
  requireFeature("inventory"),
  requireRole("OWNER", "ADMIN"),
  inventoryController.createStockTransfer,
);
router.patch(
  "/:slug/transfer/:transferId",
  loadOrgWithMembership,
  requireFeature("inventory"),
  requireRole("OWNER", "ADMIN"),
  inventoryController.completeStockTransfer,
);
router.get(
  "/:slug/purchase-orders",
  loadOrg,
  requireFeature("inventory"),
  inventoryController.getPurchaseOrders,
);
router.get(
  "/:slug/purchase-orders/:poId",
  loadOrg,
  requireFeature("inventory"),
  inventoryController.getPurchaseOrder,
);
router.post(
  "/:slug/purchase-orders",
  loadOrgWithMembership,
  requireFeature("inventory"),
  requireRole("OWNER", "ADMIN"),
  inventoryController.createPurchaseOrder,
);
router.patch(
  "/:slug/purchase-orders/:poId",
  loadOrgWithMembership,
  requireFeature("inventory"),
  requireRole("OWNER", "ADMIN"),
  inventoryController.updatePurchaseOrder,
);
router.post(
  "/:slug/purchase-orders/:poId/receive",
  loadOrgWithMembership,
  requireFeature("inventory"),
  requireRole("OWNER", "ADMIN"),
  inventoryController.receivePurchaseOrder,
);
router.post(
  "/:slug/purchase-orders/:poId/cancel",
  loadOrgWithMembership,
  requireFeature("inventory"),
  requireRole("OWNER", "ADMIN"),
  inventoryController.cancelPurchaseOrder,
);

export default router;
