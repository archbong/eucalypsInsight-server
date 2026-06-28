"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.saleQuerySchema = exports.updatePaymentSchema = exports.updateSaleStatusSchema = exports.createSaleSchema = void 0;
const zod_1 = require("zod");
const client_1 = require("@prisma/client");
exports.createSaleSchema = zod_1.z.object({
    customerId: zod_1.z.string().optional(),
    paymentMethod: zod_1.z.enum(client_1.PaymentMethod).default("CASH"),
    notes: zod_1.z.string().optional(),
    discount: zod_1.z.number().min(0).default(0),
    tax: zod_1.z.number().min(0).default(0),
    amountPaid: zod_1.z.number().min(0).default(0),
    items: zod_1.z.array(zod_1.z.object({
        productId: zod_1.z.string().min(1, "Product ID is required"),
        variantId: zod_1.z.string().optional(),
        quantity: zod_1.z.number().positive("Quantity must be positive"),
        unitPrice: zod_1.z.number().min(0, "Unit price must be positive"),
        discountAmount: zod_1.z.number().min(0).default(0),
    })).min(1, "At least one item is required"),
    delivery: zod_1.z.object({
        deliveryAddress: zod_1.z.string().min(1, "Delivery address is required"),
        city: zod_1.z.string().optional(),
        state: zod_1.z.string().optional(),
        deliveryFee: zod_1.z.number().min(0).default(0),
        estimatedAt: zod_1.z.coerce.date().optional(),
        notes: zod_1.z.string().optional(),
        assignedToId: zod_1.z.string().optional(),
    }).optional(),
});
exports.updateSaleStatusSchema = zod_1.z.object({
    status: zod_1.z.enum(client_1.SaleStatus),
});
exports.updatePaymentSchema = zod_1.z.object({
    amountPaid: zod_1.z.number().min(0),
    paymentMethod: zod_1.z.enum(client_1.PaymentMethod),
});
exports.saleQuerySchema = zod_1.z.object({
    status: zod_1.z.enum(client_1.SaleStatus).optional(),
    paymentStatus: zod_1.z.enum(client_1.PaymentStatus).optional(),
    customerId: zod_1.z.string().optional(),
    from: zod_1.z.coerce.date().optional(),
    to: zod_1.z.coerce.date().optional(),
    page: zod_1.z.coerce.number().min(1).default(1),
    limit: zod_1.z.coerce.number().min(1).max(100).default(20),
});
