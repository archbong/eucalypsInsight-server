"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.inventoryQuerySchema = exports.updatePurchaseOrderStatusSchema = exports.receivePurchaseOrderSchema = exports.createPurchaseOrderSchema = exports.stockTransferSchema = exports.stockMovementSchema = void 0;
const zod_1 = require("zod");
const client_1 = require("@prisma/client");
exports.stockMovementSchema = zod_1.z.object({
    productId: zod_1.z.string().min(1).openapi({ example: "prod_123456" }),
    variantId: zod_1.z.string().optional().openapi({ example: "var_123456" }),
    type: zod_1.z.enum(client_1.InventoryMovementType).openapi({ example: "IN" }),
    quantity: zod_1.z
        .number()
        .positive("Quantity must be positive")
        .openapi({ example: 10 }),
    costPrice: zod_1.z.number().min(0).optional().openapi({ example: 899.99 }),
    note: zod_1.z.string().optional().openapi({ example: "Restocking inventory" }),
    reference: zod_1.z.string().optional().openapi({ example: "PO-2024-001" }),
});
exports.stockTransferSchema = zod_1.z.object({
    toWarehouseId: zod_1.z
        .string()
        .min(1, "Destination warehouse is required")
        .openapi({ example: "warehouse_123456" }),
    reference: zod_1.z.string().optional().openapi({ example: "ST-A1B2C3D4" }),
    note: zod_1.z
        .string()
        .optional()
        .openapi({ example: "Transfer to main warehouse" }),
    items: zod_1.z
        .array(zod_1.z.object({
        productId: zod_1.z.string().openapi({ example: "prod_123456" }),
        variantId: zod_1.z.string().optional().openapi({ example: "var_123456" }),
        quantity: zod_1.z.number().positive().openapi({ example: 5 }),
    }))
        .min(1, "At least one item is required")
        .openapi({
        example: [
            { productId: "prod_123456", quantity: 5 },
            { productId: "prod_789012", quantity: 3, variantId: "var_789012" },
        ],
    }),
});
exports.createPurchaseOrderSchema = zod_1.z.object({
    supplierId: zod_1.z
        .string()
        .min(1, "Supplier is required")
        .openapi({ example: "sup_123456" }),
    notes: zod_1.z.string().optional().openapi({ example: "Urgent order for Q4" }),
    expectedAt: zod_1.z.coerce
        .date()
        .optional()
        .openapi({ example: "2024-12-15T00:00:00Z" }),
    items: zod_1.z
        .array(zod_1.z.object({
        productId: zod_1.z.string().openapi({ example: "prod_123456" }),
        variantId: zod_1.z.string().optional().openapi({ example: "var_123456" }),
        quantity: zod_1.z.number().positive().openapi({ example: 20 }),
        costPrice: zod_1.z.number().min(0).openapi({ example: 899.99 }),
    }))
        .min(1, "At least one item is required")
        .openapi({
        example: [
            { productId: "prod_123456", quantity: 20, costPrice: 899.99 },
            {
                productId: "prod_789012",
                quantity: 15,
                costPrice: 499.99,
                variantId: "var_789012",
            },
        ],
    }),
});
exports.receivePurchaseOrderSchema = zod_1.z.object({
    items: zod_1.z
        .array(zod_1.z.object({
        purchaseOrderItemId: zod_1.z.string().openapi({ example: "poi_123456" }),
        receivedQty: zod_1.z.number().min(0).openapi({ example: 18 }),
    }))
        .openapi({
        example: [
            { purchaseOrderItemId: "poi_123456", receivedQty: 18 },
            { purchaseOrderItemId: "poi_789012", receivedQty: 15 },
        ],
    }),
});
exports.updatePurchaseOrderStatusSchema = zod_1.z.object({
    status: zod_1.z.enum(client_1.PurchaseOrderStatus).openapi({ example: "RECEIVED" }),
});
exports.inventoryQuerySchema = zod_1.z.object({
    productId: zod_1.z.string().optional().openapi({ example: "prod_123456" }),
    lowStock: zod_1.z.coerce.boolean().optional().openapi({ example: true }),
    page: zod_1.z.coerce.number().min(1).default(1).openapi({ example: 1 }),
    limit: zod_1.z.coerce.number().min(1).max(100).default(20).openapi({ example: 20 }),
});
