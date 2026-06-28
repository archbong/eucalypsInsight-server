"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.warehouseController = void 0;
const warehouse_service_1 = require("./warehouse.service");
const warehouse_validator_1 = require("./warehouse.validator");
exports.warehouseController = {
    async createWarehouse(req, res, next) {
        const result = warehouse_validator_1.createWarehouseSchema.safeParse(req.body);
        if (!result.success) {
            res
                .status(400)
                .json({ success: false, errors: result.error.flatten().fieldErrors });
            return;
        }
        try {
            const warehouse = await warehouse_service_1.warehouseService.createWarehouse(result.data, req.org.id, req.auth.userId);
            res.status(201).json({ success: true, data: warehouse });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message });
        }
    },
    async getWarehouse(req, res, next) {
        try {
            const warehouse = await warehouse_service_1.warehouseService.getWarehouse(req.org.id);
            res.status(200).json({ success: true, data: warehouse });
        }
        catch (err) {
            res.status(404).json({ success: false, message: err.message });
        }
    },
    async updateWarehouse(req, res, next) {
        const result = warehouse_validator_1.updateWarehouseSchema.safeParse(req.body);
        if (!result.success) {
            res
                .status(400)
                .json({ success: false, errors: result.error.flatten().fieldErrors });
            return;
        }
        try {
            const warehouse = await warehouse_service_1.warehouseService.updateWarehouse(req.org.id, result.data, req.auth.userId);
            res.status(200).json({ success: true, data: warehouse });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message });
        }
    },
    async getWarehouseStats(req, res, next) {
        try {
            const stats = await warehouse_service_1.warehouseService.getWarehouseStats(req.org.id);
            res.status(200).json({ success: true, data: stats });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message });
        }
    },
};
