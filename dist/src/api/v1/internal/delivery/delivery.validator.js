"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deliveryQuerySchema = exports.updateDeliverySchema = void 0;
const zod_1 = require("zod");
const client_1 = require("@prisma/client");
exports.updateDeliverySchema = zod_1.z.object({
    status: zod_1.z.enum(client_1.DeliveryStatus).optional(),
    trackingNumber: zod_1.z.string().optional(),
    deliveryAddress: zod_1.z.string().optional(),
    city: zod_1.z.string().optional(),
    state: zod_1.z.string().optional(),
    deliveryFee: zod_1.z.number().min(0).optional(),
    estimatedAt: zod_1.z.coerce.date().optional(),
    dispatchedAt: zod_1.z.coerce.date().optional(),
    deliveredAt: zod_1.z.coerce.date().optional(),
    notes: zod_1.z.string().optional(),
    assignedToId: zod_1.z.string().optional(),
});
exports.deliveryQuerySchema = zod_1.z.object({
    status: zod_1.z.enum(client_1.DeliveryStatus).optional(),
    from: zod_1.z.coerce.date().optional(),
    to: zod_1.z.coerce.date().optional(),
    page: zod_1.z.coerce.number().min(1).default(1),
    limit: zod_1.z.coerce.number().min(1).max(100).default(20),
});
