"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const apiKey_middleware_1 = require("@shared/middleware/apiKey.middleware");
const product_controller_1 = require("../product.controller");
const router = (0, express_1.Router)();
router.get("/", apiKey_middleware_1.resolveApiKey, product_controller_1.productController.getProducts);
router.get("/:productId", apiKey_middleware_1.resolveApiKey, product_controller_1.productController.getProduct);
exports.default = router;
