import { Router } from "express";
import { authenticate } from "@shared/middleware/authenticate";
import {
  loadOrg,
  loadOrgWithMembership,
  requireRole,
} from "@shared/middleware/org.middleware";
import { requireFeature } from "@v1/internal/feature-gates/features.middleware";
import { warehouseController } from "./warehouse.controller";

const router = Router();
router.use(authenticate);

router.get(
  "/:slug",
  loadOrg,
  requireFeature("warehouses"),
  warehouseController.getWarehouse,
);
router.post(
  "/:slug",
  loadOrgWithMembership,
  requireFeature("warehouses"),
  requireRole("OWNER"),
  warehouseController.createWarehouse,
);
router.put(
  "/:slug/:warehouseId",
  loadOrgWithMembership,
  requireFeature("warehouses"),
  requireRole("OWNER", "ADMIN"),
  warehouseController.updateWarehouse,
);
router.delete(
  "/:slug/:warehouseId",
  loadOrgWithMembership,
  requireFeature("warehouses"),
  requireRole("OWNER"),
  warehouseController.deleteWarehouse,
);
router.get(
  "/:slug/stats",
  loadOrg,
  requireFeature("warehouses"),
  warehouseController.getWarehouseStats,
);

export default router;
