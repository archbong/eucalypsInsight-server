"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authenticate_1 = require("@shared/middleware/authenticate");
const org_middleware_1 = require("@shared/middleware/org.middleware");
const features_middleware_1 = require("@v1/internal/feature-gates/features.middleware");
const sale_controller_1 = require("../sale.controller");
const router = (0, express_1.Router)();
router.use(authenticate_1.authenticate);
router.get("/:slug", org_middleware_1.loadOrg, (0, features_middleware_1.requireFeature)("sales"), sale_controller_1.saleController.getSales);
router.get("/:slug/stats", org_middleware_1.loadOrg, (0, features_middleware_1.requireFeature)("sales"), sale_controller_1.saleController.getSalesStats);
router.post("/:slug", org_middleware_1.loadOrg, (0, features_middleware_1.requireFeature)("sales"), sale_controller_1.saleController.createSale);
// Wildcard /:saleId routes AFTER static segments
router.get("/:slug/:saleId", org_middleware_1.loadOrg, (0, features_middleware_1.requireFeature)("sales"), sale_controller_1.saleController.getSale);
router.patch("/:slug/:saleId/status", org_middleware_1.loadOrg, (0, features_middleware_1.requireFeature)("sales"), sale_controller_1.saleController.updateSaleStatus);
router.patch("/:slug/:saleId/payment", org_middleware_1.loadOrg, (0, features_middleware_1.requireFeature)("sales"), sale_controller_1.saleController.updatePayment);
router.delete("/:slug/:saleId", org_middleware_1.loadOrg, (0, features_middleware_1.requireFeature)("sales"), sale_controller_1.saleController.cancelSale);
exports.default = router;
