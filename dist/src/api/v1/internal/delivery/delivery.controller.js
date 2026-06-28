"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deliveryController = void 0;
const delivery_service_1 = require("./delivery.service");
const delivery_validator_1 = require("./delivery.validator");
const response_1 = require("@shared/http/response");
const zodFieldError_util_1 = require("@shared/utils/zodFieldError.util");
exports.deliveryController = {
    async getDeliveries(req, res, next) {
        const result = delivery_validator_1.deliveryQuerySchema.safeParse(req.query);
        if (!result.success) {
            response_1.HttpResponse.badRequest(res, "Validation failed", (0, zodFieldError_util_1.zodFieldError)(result));
            return;
        }
        try {
            const data = await delivery_service_1.deliveryService.getDeliveries(req.org.id, result.data);
            response_1.HttpResponse.success(res, data);
        }
        catch (err) {
            next(err);
        }
    },
    async getDelivery(req, res, next) {
        try {
            const delivery = await delivery_service_1.deliveryService.getDelivery(req.params.deliveryId, req.org.id);
            response_1.HttpResponse.success(res, delivery);
        }
        catch (err) {
            next(err);
        }
    },
    async updateDelivery(req, res, next) {
        const result = delivery_validator_1.updateDeliverySchema.safeParse(req.body);
        if (!result.success) {
            response_1.HttpResponse.badRequest(res, "Validation failed", (0, zodFieldError_util_1.zodFieldError)(result));
            return;
        }
        try {
            const delivery = await delivery_service_1.deliveryService.updateDelivery(req.params.deliveryId, result.data, req.org.id, req.auth.userId);
            response_1.HttpResponse.success(res, delivery);
        }
        catch (err) {
            next(err);
        }
    },
    async getDeliveryStats(req, res, next) {
        try {
            const stats = await delivery_service_1.deliveryService.getDeliveryStats(req.org.id);
            response_1.HttpResponse.success(res, stats);
        }
        catch (err) {
            next(err);
        }
    },
};
