import { z } from "zod";
import { PaymentMethod, PaymentStatus, SaleStatus } from "@prisma/client";

export const createSaleSchema = z.object({
  customerId: z.string().optional(),
  guest: z.object({
    firstName: z.string().min(1),
    lastName:  z.string().optional(),
    email:     z.string().email().optional(),
    phone:     z.string().optional(),
    address:   z.string().optional(),
  }).optional(),
  paymentMethod: z.enum(PaymentMethod).default("CASH"),
  notes: z.string().optional(),
  discount: z.number().min(0).default(0),
  tax: z.number().min(0).default(0),
  amountPaid: z.number().min(0).default(0),
  items: z
    .array(
      z.object({
        productId: z.string().min(1, "Product ID is required"),
        variantId: z.string().optional(),
        quantity: z.number().positive("Quantity must be positive"),
        unitPrice: z.number().min(0, "Unit price must be positive"),
        discountAmount: z.number().min(0).default(0),
      }),
    )
    .min(1, "At least one item is required"),
  delivery: z
    .object({
      deliveryAddress: z.string().min(1, "Delivery address is required"),
      city: z.string().optional(),
      state: z.string().optional(),
      deliveryFee: z.number().min(0).default(0),
      estimatedAt: z.coerce.date().optional(),
      notes: z.string().optional(),
      assignedToId: z.string().optional(),
    })
    .optional(),
});

export const updateSaleStatusSchema = z.object({
  status: z.enum(SaleStatus),
});

export const updatePaymentSchema = z.object({
  amountPaid: z.number().min(0),
  paymentMethod: z.enum(PaymentMethod),
});

export const saleQuerySchema = z.object({
  status: z.enum(SaleStatus).optional(),
  paymentStatus: z.enum(PaymentStatus).optional(),
  customerId: z.string().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
});

export type CreateSaleInput = z.infer<typeof createSaleSchema>;
export type UpdateSaleStatusInput = z.infer<typeof updateSaleStatusSchema>;
export type UpdatePaymentInput = z.infer<typeof updatePaymentSchema>;
export type SaleQueryInput = z.infer<typeof saleQuerySchema>;
