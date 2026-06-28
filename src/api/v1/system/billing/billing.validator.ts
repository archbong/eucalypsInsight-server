import { z } from "zod";
import { BillingInterval } from "@prisma/client";

export const initializePaymentSchema = z.object({
  planId: z.string().min(1, "Plan ID is required").openapi({
    example: "plan_premium_001",
    description: "The unique ID of the subscription plan",
  }),
  billingInterval: z.enum(BillingInterval).default("MONTHLY").openapi({
    example: "MONTHLY",
    description: "How often the user will be billed",
  }),
});

export const verifyPaymentSchema = z.object({
  transaction_id: z.string().min(1, "Transaction ID is required").openapi({
    example: "123456789",
    description: "Flutterwave transaction ID",
  }),
});

export const createPlanSchema = z
  .object({
    name: z
      .string()
      .min(1, "Plan name is required")
      .openapi({ example: "Pro Growth Plan" }),
    description: z
      .string()
      .optional()
      .openapi({ example: "Best for scaling teams up to 20 members" }),
    monthlyPriceInCents: z
      .number()
      .min(0, "Monthly price must be a positive number")
      .openapi({
        example: 2900,
        description: "Price in cents (e.g., 2900 = $29.00)",
      }),
    yearlyPriceInCents: z
      .number()
      .min(0, "Yearly price must be a positive number")
      .openapi({
        example: 29000,
        description: "Price in cents (e.g., 29000 = $290.00)",
      }),
    maxMembers: z.number().default(5).openapi({ example: 10 }),
    maxProjects: z.number().default(10).openapi({ example: 50 }),
  })
  .openapi("CreatePlanRequest");

export type InitializePaymentInput = z.infer<typeof initializePaymentSchema>;
export type VerifyPaymentInput = z.infer<typeof verifyPaymentSchema>;
export type CreatePlanInput = z.infer<typeof createPlanSchema>;
