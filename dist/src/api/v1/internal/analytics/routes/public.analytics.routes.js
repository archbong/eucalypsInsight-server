"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const analytics_controller_1 = require("../analytics.controller");
const apiKey_middleware_1 = require("@shared/middleware/apiKey.middleware");
const router = (0, express_1.Router)();
router.use(apiKey_middleware_1.resolveApiKey);
/**
 * PUBLIC ANALYTICS (safe exposure only)
 */
router.get("/metrics", analytics_controller_1.analyticsController.getDashboardMetrics);
router.get("/revenue", analytics_controller_1.analyticsController.getRevenueData);
router.get("/customers/acquisition", analytics_controller_1.analyticsController.getCustomerAcquisition);
exports.default = router;
