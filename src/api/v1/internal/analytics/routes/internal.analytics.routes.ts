import { Router } from "express";
import { analyticsController } from "../analytics.controller";
import { authenticate } from "@shared/middleware/authenticate";
import { loadOrg, attachMembership } from "@shared/middleware/org.middleware";
import { requireRole } from "@shared/middleware/org.middleware";
import { requireFeature } from "@v1/internal/feature-gates/features.middleware";

const router = Router();

router.use(authenticate);

/**
 * INTERNAL ANALYTICS (full org visibility)
 */
router.get(
  "/:slug/metrics",
  loadOrg,
  attachMembership,
  requireFeature("analytics"),
  analyticsController.getDashboardMetrics,
);
router.get(
  "/:slug/revenue",
  loadOrg,
  attachMembership,
  requireFeature("analytics"),
  analyticsController.getRevenueData,
);
router.get(
  "/:slug/customers/acquisition",
  loadOrg,
  attachMembership,
  requireFeature("analytics"),
  analyticsController.getCustomerAcquisition,
);
router.get(
  "/:slug/customers/top",
  loadOrg,
  attachMembership,
  requireFeature("analytics"),
  analyticsController.getTopCustomers,
);

router.get(
  "/:slug/inventory",
  loadOrg,
  attachMembership,
  requireFeature("analytics"),
  analyticsController.getInventoryAnalytics,
);
router.get(
  "/:slug/channels",
  loadOrg,
  attachMembership,
  requireFeature("analytics"),
  analyticsController.getSalesChannelAnalytics,
);
router.get(
  "/:slug/products",
  loadOrg,
  attachMembership,
  requireFeature("analytics"),
  analyticsController.getProductAnalytics,
);

/**
 * Export requires elevated role
 */
router.post(
  "/:slug/export",
  loadOrg,
  attachMembership,
  requireFeature("analytics"),
  requireRole("OWNER", "ADMIN"),
  analyticsController.exportAnalytics,
);

router.get(
  "/:slug/exports/:id/status",
  loadOrg,
  attachMembership,
  requireFeature("analytics"),
  analyticsController.getExportStatus,
);

router.get(
  "/:slug/exports/:id/download",
  loadOrg,
  attachMembership,
  requireFeature("analytics"),
  analyticsController.downloadExport,
);

export default router;
