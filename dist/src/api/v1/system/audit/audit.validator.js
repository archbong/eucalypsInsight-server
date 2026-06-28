"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getLogsSchema = void 0;
const zod_1 = require("zod");
const client_1 = require("@prisma/client");
exports.getLogsSchema = zod_1.z.object({
    action: zod_1.z.enum(client_1.AuditAction).optional().openapi({
        example: Object.values(client_1.AuditAction)[0], // Grabs the first enum value as an example
        description: "Filter by the type of action performed"
    }),
    entity: zod_1.z.string().optional().openapi({
        example: "inventory",
        description: "Filter by the entity name (e.g., 'user', 'order')"
    }),
    userId: zod_1.z.string().optional().openapi({
        example: "user_123456",
        description: "Filter logs for a specific user ID"
    }),
    from: zod_1.z.coerce.date().optional().openapi({
        example: "2024-01-01T00:00:00Z",
        description: "Start date for the log range"
    }),
    to: zod_1.z.coerce.date().optional().openapi({
        example: "2024-12-31T23:59:59Z",
        description: "End date for the log range"
    }),
    page: zod_1.z.coerce.number().min(1).default(1).openapi({
        example: 1,
        description: "The page number for pagination"
    }),
    limit: zod_1.z.coerce.number().min(1).max(100).default(20).openapi({
        example: 20,
        description: "Number of logs per page (max 100)"
    }),
}).openapi("GetLogsRequest");
