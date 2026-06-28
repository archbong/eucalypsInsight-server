"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.invoiceQuerySchema = exports.updateInvoiceSchema = void 0;
const zod_1 = require("zod");
const client_1 = require("@prisma/client");
exports.updateInvoiceSchema = zod_1.z.object({
    status: zod_1.z.enum(client_1.InvoiceStatus).optional(),
    dueDate: zod_1.z.coerce.date().optional(),
    notes: zod_1.z.string().optional(),
    termsAndConditions: zod_1.z.string().optional(),
});
exports.invoiceQuerySchema = zod_1.z.object({
    status: zod_1.z.enum(client_1.InvoiceStatus).optional(),
    from: zod_1.z.coerce.date().optional(),
    to: zod_1.z.coerce.date().optional(),
    page: zod_1.z.coerce.number().min(1).default(1),
    limit: zod_1.z.coerce.number().min(1).max(100).default(20),
});
