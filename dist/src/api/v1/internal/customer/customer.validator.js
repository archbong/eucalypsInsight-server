"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.customerQuerySchema = exports.updateCustomerSchema = exports.createCustomerSchema = void 0;
const zod_1 = require("zod");
const client_1 = require("@prisma/client");
exports.createCustomerSchema = zod_1.z.object({
    type: zod_1.z.nativeEnum(client_1.CustomerType).default("WALK_IN"),
    firstName: zod_1.z.string().min(1, "First name is required"),
    lastName: zod_1.z.string().optional(),
    email: zod_1.z.email().optional(),
    phone: zod_1.z.string().optional(),
    address: zod_1.z.string().optional(),
    city: zod_1.z.string().optional(),
    state: zod_1.z.string().optional(),
    company: zod_1.z.string().optional(),
    status: zod_1.z.nativeEnum(client_1.CustomerStatus).optional(),
    notes: zod_1.z.string().optional(),
});
exports.updateCustomerSchema = exports.createCustomerSchema.partial();
exports.customerQuerySchema = zod_1.z.object({
    search: zod_1.z.string().optional(),
    type: zod_1.z.nativeEnum(client_1.CustomerType).optional(),
    status: zod_1.z.nativeEnum(client_1.CustomerStatus).optional(),
    page: zod_1.z.coerce.number().min(1).default(1),
    limit: zod_1.z.coerce.number().min(1).max(100).default(20),
});
