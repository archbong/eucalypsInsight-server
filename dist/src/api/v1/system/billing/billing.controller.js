"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.billingController = void 0;
const billing_service_1 = require("./billing.service");
const billing_validator_1 = require("./billing.validator");
const zodFieldError_util_1 = require("@shared/utils/zodFieldError.util");
const response_1 = require("@shared/http/response");
exports.billingController = {
    // Get Plans
    async getPlans(req, res, next) {
        try {
            const plans = await billing_service_1.billingService.getPlans();
            return response_1.HttpResponse.success(res, plans);
        }
        catch (err) {
            next(err);
        }
    },
    // Create Plan
    async createPlan(req, res, next) {
        const result = billing_validator_1.createPlanSchema.safeParse(req.body);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const plan = await billing_service_1.billingService.createPlan(result.data);
            res.status(201).json({ success: true, data: plan });
        }
        catch (err) {
            next(err);
        }
    },
    // Initialize Payment
    async initializePayment(req, res, next) {
        const result = billing_validator_1.initializePaymentSchema.safeParse(req.body);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const data = await billing_service_1.billingService.initializePayment(result.data, req.org.id, req.auth.userId);
            return response_1.HttpResponse.success(res, data);
        }
        catch (err) {
            next(err);
        }
    },
    async verifyPayment(req, res, next) {
        const result = billing_validator_1.verifyPaymentSchema.safeParse(req.query);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Invalid request query", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const subscription = await billing_service_1.billingService.verifyPayment(result.data.transaction_id);
            return response_1.HttpResponse.success(res, subscription);
        }
        catch (err) {
            next(err);
        }
    },
    async getSubscription(req, res, next) {
        try {
            const subscription = await billing_service_1.billingService.getSubscription(req.org.id);
            return response_1.HttpResponse.success(res, subscription);
        }
        catch (err) {
            next(err);
        }
    },
    async cancelSubscription(req, res, next) {
        try {
            const subscription = await billing_service_1.billingService.cancelSubscription(req.org.id, req.auth.userId);
            return response_1.HttpResponse.success(res, subscription);
        }
        catch (err) {
            next(err);
        }
    },
    async handleWebhook(req, res, next) {
        const signature = req.headers["verif-hash"];
        if (!signature) {
            return response_1.HttpResponse.unauthorized(res, "No signature provided");
        }
        try {
            await billing_service_1.billingService.handleWebhook(req.body, signature, req.rawBody || "");
            return response_1.HttpResponse.success(res, { success: true });
        }
        catch (err) {
            next(err);
        }
    },
};
