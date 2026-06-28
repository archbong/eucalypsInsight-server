"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.inventoryController = void 0;
const inventory_service_1 = require("./inventory.service");
const inventory_validator_1 = require("./inventory.validator");
const response_1 = require("@shared/http/response");
const zodFieldError_util_1 = require("@shared/utils/zodFieldError.util");
exports.inventoryController = {
    async getInventory(req, res, next) {
        const result = inventory_validator_1.inventoryQuerySchema.safeParse(req.query);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Invalid query parameters", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const data = await inventory_service_1.inventoryService.getInventory(req.org.id, result.data);
            return response_1.HttpResponse.success(res, data);
        }
        catch (err) {
            next(err);
        }
    },
    async recordMovement(req, res, next) {
        const result = inventory_validator_1.stockMovementSchema.safeParse(req.body);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const data = await inventory_service_1.inventoryService.recordMovement(result.data, req.org.id, req.auth.userId);
            return response_1.HttpResponse.created(res, data);
        }
        catch (err) {
            next(err);
        }
    },
    async createStockTransfer(req, res, next) {
        const result = inventory_validator_1.stockTransferSchema.safeParse(req.body);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const transfer = await inventory_service_1.inventoryService.createStockTransfer(result.data, req.org.id, req.auth.userId);
            return response_1.HttpResponse.created(res, transfer);
        }
        catch (err) {
            next(err);
        }
    },
    async completeStockTransfer(req, res, next) {
        try {
            const data = await inventory_service_1.inventoryService.completeStockTransfer(req.params.transferId, req.org.id, req.auth.userId);
            return response_1.HttpResponse.success(res, data);
        }
        catch (err) {
            next(err);
        }
    },
    async createPurchaseOrder(req, res, next) {
        const result = inventory_validator_1.createPurchaseOrderSchema.safeParse(req.body);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const po = await inventory_service_1.inventoryService.createPurchaseOrder(result.data, req.org.id, req.auth.userId);
            return response_1.HttpResponse.created(res, po);
        }
        catch (err) {
            next(err);
        }
    },
    async receivePurchaseOrder(req, res, next) {
        const result = inventory_validator_1.receivePurchaseOrderSchema.safeParse(req.body);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const data = await inventory_service_1.inventoryService.receivePurchaseOrder(req.params.poId, result.data, req.org.id, req.auth.userId);
            return response_1.HttpResponse.success(res, data);
        }
        catch (err) {
            next(err);
        }
    },
    async getPurchaseOrders(req, res, next) {
        try {
            const data = await inventory_service_1.inventoryService.getPurchaseOrders(req.org.id);
            return response_1.HttpResponse.success(res, data);
        }
        catch (err) {
            next(err);
        }
    },
    async getInventoryValuation(req, res, next) {
        try {
            const data = await inventory_service_1.inventoryService.getInventoryValuation(req.org.id);
            return response_1.HttpResponse.success(res, data);
        }
        catch (err) {
            next(err);
        }
    },
};
