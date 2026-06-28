"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authenticate_1 = require("@shared/middleware/authenticate");
const org_middleware_1 = require("@shared/middleware/org.middleware");
const product_controller_1 = require("../product.controller");
const router = (0, express_1.Router)();
router.use(authenticate_1.authenticate);
// Static-segment routes MUST come before wildcard /:productId routes
router.get("/:slug", org_middleware_1.loadOrg, product_controller_1.productController.getProducts);
router.get("/:slug/categories", org_middleware_1.loadOrg, product_controller_1.productController.getCategories);
router.post("/:slug/categories", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), product_controller_1.productController.createCategory);
router.get("/:slug/suppliers", org_middleware_1.loadOrg, product_controller_1.productController.getSuppliers);
router.post("/:slug/suppliers", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), product_controller_1.productController.createSupplier);
// Wildcard /:productId routes come AFTER static segments
router.get("/:slug/:productId", org_middleware_1.loadOrg, product_controller_1.productController.getProduct);
router.get("/:slug/:productId/inventory", org_middleware_1.loadOrg, product_controller_1.productController.getProductStats);
router.patch("/:slug/:productId", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), product_controller_1.productController.updateProduct);
router.delete("/:slug/:productId", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), product_controller_1.productController.deleteProduct);
router.post("/:slug", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), product_controller_1.productController.createProduct);
exports.default = router;
