"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.saleController = void 0;
const sale_service_1 = require("./sale.service");
const sale_validator_1 = require("./sale.validator");
const response_1 = require("@shared/http/response");
const zodFieldError_util_1 = require("@shared/utils/zodFieldError.util");
exports.saleController = {
    async createSale(req, res, next) {
        const result = sale_validator_1.createSaleSchema.safeParse(req.body);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const sale = await sale_service_1.saleService.createSale(result.data, req.org.id, req.auth.userId);
            return response_1.HttpResponse.created(res, sale);
        }
        catch (err) {
            next(err);
        }
    },
    async getSales(req, res, next) {
        const result = sale_validator_1.saleQuerySchema.safeParse(req.query);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Invalid request query", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const data = await sale_service_1.saleService.getSales(req.org.id, result.data);
            return response_1.HttpResponse.success(res, data);
        }
        catch (err) {
            next(err);
        }
    },
    async getSale(req, res, next) {
        try {
            const sale = await sale_service_1.saleService.getSale(req.params.saleId, req.org.id);
            return response_1.HttpResponse.success(res, sale);
        }
        catch (err) {
            next(err);
        }
    },
    async updateSaleStatus(req, res, next) {
        const result = sale_validator_1.updateSaleStatusSchema.safeParse(req.body);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const sale = await sale_service_1.saleService.updateSaleStatus(req.params.saleId, result.data, req.org.id, req.auth.userId);
            return response_1.HttpResponse.success(res, sale);
        }
        catch (err) {
            next(err);
        }
    },
    async updatePayment(req, res, next) {
        const result = sale_validator_1.updatePaymentSchema.safeParse(req.body);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const sale = await sale_service_1.saleService.updatePayment(req.params.saleId, result.data, req.org.id, req.auth.userId);
            return response_1.HttpResponse.success(res, sale);
        }
        catch (err) {
            next(err);
        }
    },
    async cancelSale(req, res, next) {
        try {
            const data = await sale_service_1.saleService.cancelSale(req.params.saleId, req.org.id, req.auth.userId);
            return response_1.HttpResponse.success(res, data);
        }
        catch (err) {
            next(err);
        }
    },
    async getSalesStats(req, res, next) {
        try {
            const stats = await sale_service_1.saleService.getSalesStats(req.org.id);
            return response_1.HttpResponse.success(res, stats);
        }
        catch (err) {
            next(err);
        }
    },
};
