"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.customerController = void 0;
const customer_service_1 = require("./customer.service");
const customer_validator_1 = require("./customer.validator");
const response_1 = require("@shared/http/response");
const zodFieldError_util_1 = require("@shared/utils/zodFieldError.util");
exports.customerController = {
    async createCustomer(req, res, next) {
        const result = customer_validator_1.createCustomerSchema.safeParse(req.body);
        if (!result.success) {
            const treeErrors = (0, zodFieldError_util_1.zodFieldError)(result);
            return response_1.HttpResponse.badRequest(res, "Invalid request body", treeErrors);
        }
        try {
            const customer = await customer_service_1.customerService.createCustomer(result.data, req.org.id, req.auth.userId);
            return response_1.HttpResponse.created(res, {
                success: true,
                data: customer,
            });
        }
        catch (err) {
            next(err);
        }
    },
    async getCustomers(req, res, next) {
        const result = customer_validator_1.customerQuerySchema.safeParse(req.query);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Invalid query parameters", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const data = await customer_service_1.customerService.getCustomers(req.org.id, result.data);
            return response_1.HttpResponse.success(res, data);
        }
        catch (err) {
            next(err);
        }
    },
    async getCustomer(req, res, next) {
        try {
            const customer = await customer_service_1.customerService.getCustomer(req.params.customerId, req.org.id);
            return response_1.HttpResponse.success(res, customer);
        }
        catch (err) {
            next(err);
        }
    },
    async updateCustomer(req, res, next) {
        const result = customer_validator_1.updateCustomerSchema.safeParse(req.body);
        if (!result.success) {
            const treeErrors = (0, zodFieldError_util_1.zodFieldError)(result);
            return response_1.HttpResponse.badRequest(res, "Invalid request body", treeErrors);
        }
        try {
            const customer = await customer_service_1.customerService.updateCustomer(req.params.customerId, result.data, req.org.id, req.auth.userId);
            return response_1.HttpResponse.success(res, customer);
        }
        catch (err) {
            next(err);
        }
    },
    async deleteCustomer(req, res, next) {
        try {
            await customer_service_1.customerService.deleteCustomer(req.params.customerId, req.org.id, req.auth.userId);
            return response_1.HttpResponse.success(res, {
                success: true,
                message: "Customer deactivated successfully",
            });
        }
        catch (err) {
            next(err);
        }
    },
    async getCustomerStats(req, res, next) {
        try {
            const stats = await customer_service_1.customerService.getCustomerStats(req.org.id);
            return response_1.HttpResponse.success(res, { success: true, data: stats });
        }
        catch (err) {
            next(err);
        }
    },
};
