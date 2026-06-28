import { Router } from "express";
import { authenticate } from "@shared/middleware/authenticate";
import { loadOrg } from "@shared/middleware/org.middleware";
import { requireFeature } from "@v1/internal/feature-gates/features.middleware";
import { saleController } from "../sale.controller";

const router = Router();

router.use(authenticate);

router.get("/:slug", loadOrg, requireFeature("sales"), saleController.getSales);
router.get(
  "/:slug/stats",
  loadOrg,
  requireFeature("sales"),
  saleController.getSalesStats,
);
router.post(
  "/:slug",
  loadOrg,
  requireFeature("sales"),
  saleController.createSale,
);

// Wildcard /:saleId routes AFTER static segments
router.get(
  "/:slug/:saleId",
  loadOrg,
  requireFeature("sales"),
  saleController.getSale,
);
router.patch(
  "/:slug/:saleId/status",
  loadOrg,
  requireFeature("sales"),
  saleController.updateSaleStatus,
);
router.patch(
  "/:slug/:saleId/payment",
  loadOrg,
  requireFeature("sales"),
  saleController.updatePayment,
);
router.delete(
  "/:slug/:saleId",
  loadOrg,
  requireFeature("sales"),
  saleController.cancelSale,
);

export default router;
