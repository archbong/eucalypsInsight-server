"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createPlanSchema = exports.verifyPaymentSchema = exports.initializePaymentSchema = void 0;
const zod_1 = require("zod");
const client_1 = require("@prisma/client");
exports.initializePaymentSchema = zod_1.z.object({
    planId: zod_1.z.string().min(1, "Plan ID is required").openapi({
        example: "plan_premium_001",
        description: "The unique ID of the subscription plan",
    }),
    billingInterval: zod_1.z.enum(client_1.BillingInterval).default("MONTHLY").openapi({
        example: "MONTHLY",
        description: "How often the user will be billed",
    }),
});
exports.verifyPaymentSchema = zod_1.z.object({
    transaction_id: zod_1.z.string().min(1, "Transaction ID is required").openapi({
        example: "123456789",
        description: "Flutterwave transaction ID",
    }),
});
exports.createPlanSchema = zod_1.z
    .object({
    name: zod_1.z
        .string()
        .min(1, "Plan name is required")
        .openapi({ example: "Pro Growth Plan" }),
    description: zod_1.z
        .string()
        .optional()
        .openapi({ example: "Best for scaling teams up to 20 members" }),
    monthlyPriceInCents: zod_1.z
        .number()
        .min(0, "Monthly price must be a positive number")
        .openapi({
        example: 2900,
        description: "Price in cents (e.g., 2900 = $29.00)",
    }),
    yearlyPriceInCents: zod_1.z
        .number()
        .min(0, "Yearly price must be a positive number")
        .openapi({
        example: 29000,
        description: "Price in cents (e.g., 29000 = $290.00)",
    }),
    maxMembers: zod_1.z.number().default(5).openapi({ example: 10 }),
    maxProjects: zod_1.z.number().default(10).openapi({ example: 50 }),
})
    .openapi("CreatePlanRequest");
