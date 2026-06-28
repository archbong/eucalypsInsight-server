"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const analytics_controller_1 = require("../analytics.controller");
const authenticate_1 = require("@shared/middleware/authenticate");
const router = (0, express_1.Router)();
router.use(authenticate_1.authenticate);
/**
 * SYSTEM ANALYTICS (PLATFORM LEVEL)
 * - cross-org insights
 * - usage trends
 * - billing intelligence
 */
router.get("/global/metrics", analytics_controller_1.analyticsController.getDashboardMetrics);
router.get("/global/revenue", analytics_controller_1.analyticsController.getRevenueData);
exports.default = router;
