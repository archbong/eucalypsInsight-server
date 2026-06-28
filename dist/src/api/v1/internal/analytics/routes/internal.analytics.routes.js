"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const analytics_controller_1 = require("../analytics.controller");
const authenticate_1 = require("@shared/middleware/authenticate");
const org_middleware_1 = require("@shared/middleware/org.middleware");
const org_middleware_2 = require("@shared/middleware/org.middleware");
const features_middleware_1 = require("@v1/internal/feature-gates/features.middleware");
const router = (0, express_1.Router)();
router.use(authenticate_1.authenticate);
/**
 * INTERNAL ANALYTICS (full org visibility)
 */
router.get("/:slug/metrics", org_middleware_1.loadOrg, org_middleware_1.attachMembership, (0, features_middleware_1.requireFeature)("analytics"), analytics_controller_1.analyticsController.getDashboardMetrics);
router.get("/:slug/revenue", org_middleware_1.loadOrg, org_middleware_1.attachMembership, (0, features_middleware_1.requireFeature)("analytics"), analytics_controller_1.analyticsController.getRevenueData);
router.get("/:slug/customers/acquisition", org_middleware_1.loadOrg, org_middleware_1.attachMembership, (0, features_middleware_1.requireFeature)("analytics"), analytics_controller_1.analyticsController.getCustomerAcquisition);
router.get("/:slug/customers/top", org_middleware_1.loadOrg, org_middleware_1.attachMembership, (0, features_middleware_1.requireFeature)("analytics"), analytics_controller_1.analyticsController.getTopCustomers);
router.get("/:slug/inventory", org_middleware_1.loadOrg, org_middleware_1.attachMembership, (0, features_middleware_1.requireFeature)("analytics"), analytics_controller_1.analyticsController.getInventoryAnalytics);
router.get("/:slug/channels", org_middleware_1.loadOrg, org_middleware_1.attachMembership, (0, features_middleware_1.requireFeature)("analytics"), analytics_controller_1.analyticsController.getSalesChannelAnalytics);
router.get("/:slug/products", org_middleware_1.loadOrg, org_middleware_1.attachMembership, (0, features_middleware_1.requireFeature)("analytics"), analytics_controller_1.analyticsController.getProductAnalytics);
/**
 * Export requires elevated role
 */
router.post("/:slug/export", org_middleware_1.loadOrg, org_middleware_1.attachMembership, (0, features_middleware_1.requireFeature)("analytics"), (0, org_middleware_2.requireRole)("OWNER", "ADMIN"), analytics_controller_1.analyticsController.exportAnalytics);
router.get("/:slug/exports/:id/status", org_middleware_1.loadOrg, org_middleware_1.attachMembership, (0, features_middleware_1.requireFeature)("analytics"), analytics_controller_1.analyticsController.getExportStatus);
router.get("/:slug/exports/:id/download", org_middleware_1.loadOrg, org_middleware_1.attachMembership, (0, features_middleware_1.requireFeature)("analytics"), analytics_controller_1.analyticsController.downloadExport);
exports.default = router;
