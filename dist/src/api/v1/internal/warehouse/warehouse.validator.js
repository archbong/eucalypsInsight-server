"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateWarehouseSchema = exports.createWarehouseSchema = void 0;
const zod_to_openapi_1 = require("@asteasolutions/zod-to-openapi");
const zod_1 = require("zod");
const client_1 = require("@prisma/client");
(0, zod_to_openapi_1.extendZodWithOpenApi)(zod_1.z);
exports.createWarehouseSchema = zod_1.z.object({
    name: zod_1.z
        .string()
        .min(1, "Warehouse name is required")
        .openapi({ example: "Main Warehouse" }),
    address: zod_1.z.string().optional().openapi({ example: "123 Industrial Street" }),
    city: zod_1.z.string().optional().openapi({ example: "San Francisco" }),
    state: zod_1.z.string().optional().openapi({ example: "CA" }),
    country: zod_1.z.string().default("Nigeria").openapi({ example: "USA" }),
    phone: zod_1.z.string().optional().openapi({ example: "+1-555-123-4567" }),
    email: zod_1.z.email().optional().openapi({ example: "warehouse@example.com" }),
    valuationMethod: zod_1.z
        .enum(client_1.InventoryValuationMethod)
        .default("AVERAGE_COST")
        .openapi({ example: "AVERAGE_COST" }),
});
exports.updateWarehouseSchema = exports.createWarehouseSchema.partial();
