"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.productController = void 0;
const product_service_1 = require("./product.service");
const product_validator_1 = require("./product.validator");
const zodFieldError_util_1 = require("@shared/utils/zodFieldError.util");
const response_1 = require("@shared/http/response");
exports.productController = {
    // ── Categories ────────────────────────────────────────────────────────────
    async createCategory(req, res, next) {
        const result = product_validator_1.createCategorySchema.safeParse(req.body);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const category = await product_service_1.productService.createCategory(result.data, req.org.id, req.auth.userId);
            return response_1.HttpResponse.created(res, {
                success: true,
                data: category,
            });
        }
        catch (err) {
            next(err);
        }
    },
    async getCategories(req, res, next) {
        try {
            const categories = await product_service_1.productService.getCategories(req.org.id);
            return response_1.HttpResponse.success(res, categories);
        }
        catch (err) {
            next(err);
        }
    },
    // ── Suppliers ─────────────────────────────────────────────────────────────
    async createSupplier(req, res, next) {
        const result = product_validator_1.createSupplierSchema.safeParse(req.body);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const supplier = await product_service_1.productService.createSupplier(result.data, req.org.id, req.auth.userId);
            return response_1.HttpResponse.created(res, {
                success: true,
                data: supplier,
            });
        }
        catch (err) {
            next(err);
        }
    },
    async getSuppliers(req, res, next) {
        try {
            const suppliers = await product_service_1.productService.getSuppliers(req.org.id);
            return response_1.HttpResponse.success(res, suppliers);
        }
        catch (err) {
            next(err);
        }
    },
    // ── Products ──────────────────────────────────────────────────────────────
    async createProduct(req, res, next) {
        const result = product_validator_1.createProductSchema.safeParse(req.body);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const product = await product_service_1.productService.createProduct(result.data, req.org.id, req.auth.userId);
            return response_1.HttpResponse.created(res, {
                success: true,
                data: product,
            });
        }
        catch (err) {
            next(err);
        }
    },
    async getProducts(req, res, next) {
        const result = product_validator_1.productQuerySchema.safeParse(req.query);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const data = await product_service_1.productService.getProducts(req.org.id, result.data);
            return response_1.HttpResponse.success(res, data);
        }
        catch (err) {
            next(err);
        }
    },
    async getProduct(req, res, next) {
        try {
            const product = await product_service_1.productService.getProduct(req.params.productId, req.org.id);
            return response_1.HttpResponse.success(res, product);
        }
        catch (err) {
            next(err);
        }
    },
    async updateProduct(req, res, next) {
        const result = product_validator_1.updateProductSchema.safeParse(req.body);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const product = await product_service_1.productService.updateProduct(req.params.productId, result.data, req.org.id, req.auth.userId);
            return response_1.HttpResponse.success(res, product);
        }
        catch (err) {
            next(err);
        }
    },
    async deleteProduct(req, res, next) {
        try {
            await product_service_1.productService.deleteProduct(req.params.productId, req.org.id, req.auth.userId);
            return response_1.HttpResponse.success(res, {
                success: true,
                message: "Product deactivated successfully",
            });
        }
        catch (err) {
            next(err);
        }
    },
    async getProductStats(req, res, next) {
        try {
            const orgId = req.query.orgId || req.org?.id;
            if (!orgId) {
                return response_1.HttpResponse.badRequest(res, "Organization ID is required");
            }
            const stats = await product_service_1.productService.getProductStats(orgId);
            return response_1.HttpResponse.success(res, { success: true, data: stats });
        }
        catch (err) {
            next(err);
        }
    },
};
