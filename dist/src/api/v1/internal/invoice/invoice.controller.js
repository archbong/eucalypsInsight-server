"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.invoiceController = void 0;
const invoice_service_1 = require("./invoice.service");
const invoice_validator_1 = require("./invoice.validator");
const response_1 = require("@shared/http/response");
const zodFieldError_util_1 = require("@shared/utils/zodFieldError.util");
exports.invoiceController = {
    async getInvoices(req, res, next) {
        const result = invoice_validator_1.invoiceQuerySchema.safeParse(req.query);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Invalid query parameters", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const data = await invoice_service_1.invoiceService.getInvoices(req.org.id, result.data);
            return response_1.HttpResponse.success(res, data);
        }
        catch (err) {
            next(err);
        }
    },
    async getInvoice(req, res, next) {
        try {
            const invoice = await invoice_service_1.invoiceService.getInvoice(req.params.invoiceId, req.org.id);
            return response_1.HttpResponse.success(res, { success: true, data: invoice });
        }
        catch (err) {
            next(err);
        }
    },
    async updateInvoice(req, res, next) {
        const result = invoice_validator_1.updateInvoiceSchema.safeParse(req.body);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const invoice = await invoice_service_1.invoiceService.updateInvoice(req.params.invoiceId, result.data, req.org.id, req.auth.userId);
            return response_1.HttpResponse.success(res, { success: true, data: invoice });
        }
        catch (err) {
            next(err);
        }
    },
    async getInvoiceStats(req, res, next) {
        try {
            const stats = await invoice_service_1.invoiceService.getInvoiceStats(req.org.id);
            return response_1.HttpResponse.success(res, stats);
        }
        catch (err) {
            next(err);
        }
    },
};
