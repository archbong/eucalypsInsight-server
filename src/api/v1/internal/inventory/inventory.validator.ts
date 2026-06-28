import { z } from "zod";
import { InventoryMovementType, PurchaseOrderStatus } from "@prisma/client";

export const stockMovementSchema = z.object({
  productId: z.string().min(1).openapi({ example: "prod_123456" }),
  variantId: z.string().optional().openapi({ example: "var_123456" }),
  type: z.enum(InventoryMovementType).openapi({ example: "IN" }),
  quantity: z
    .number()
    .positive("Quantity must be positive")
    .openapi({ example: 10 }),
  costPrice: z.number().min(0).optional().openapi({ example: 899.99 }),
  note: z.string().optional().openapi({ example: "Restocking inventory" }),
  reference: z.string().optional().openapi({ example: "PO-2024-001" }),
});

export const stockTransferSchema = z.object({
  toWarehouseId: z
    .string()
    .min(1, "Destination warehouse is required")
    .openapi({ example: "warehouse_123456" }),
  reference: z.string().optional().openapi({ example: "ST-A1B2C3D4" }),
  note: z
    .string()
    .optional()
    .openapi({ example: "Transfer to main warehouse" }),
  items: z
    .array(
      z.object({
        productId: z.string().openapi({ example: "prod_123456" }),
        variantId: z.string().optional().openapi({ example: "var_123456" }),
        quantity: z.number().positive().openapi({ example: 5 }),
      }),
    )
    .min(1, "At least one item is required")
    .openapi({
      example: [
        { productId: "prod_123456", quantity: 5 },
        { productId: "prod_789012", quantity: 3, variantId: "var_789012" },
      ],
    }),
});

export const createPurchaseOrderSchema = z.object({
  supplierId: z
    .string()
    .min(1, "Supplier is required")
    .openapi({ example: "sup_123456" }),
  notes: z.string().optional().openapi({ example: "Urgent order for Q4" }),
  expectedAt: z.coerce
    .date()
    .optional()
    .openapi({ example: "2024-12-15T00:00:00Z" }),
  items: z
    .array(
      z.object({
        productId: z.string().openapi({ example: "prod_123456" }),
        variantId: z.string().optional().openapi({ example: "var_123456" }),
        quantity: z.number().positive().openapi({ example: 20 }),
        costPrice: z.number().min(0).openapi({ example: 899.99 }),
      }),
    )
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

export const receivePurchaseOrderSchema = z.object({
  items: z
    .array(
      z.object({
        purchaseOrderItemId: z.string().openapi({ example: "poi_123456" }),
        receivedQty: z.number().min(0).openapi({ example: 18 }),
      }),
    )
    .openapi({
      example: [
        { purchaseOrderItemId: "poi_123456", receivedQty: 18 },
        { purchaseOrderItemId: "poi_789012", receivedQty: 15 },
      ],
    }),
});

export const updatePurchaseOrderStatusSchema = z.object({
  status: z.enum(PurchaseOrderStatus).openapi({ example: "RECEIVED" }),
});

export const inventoryQuerySchema = z.object({
  productId: z.string().optional().openapi({ example: "prod_123456" }),
  lowStock: z.coerce.boolean().optional().openapi({ example: true }),
  page: z.coerce.number().min(1).default(1).openapi({ example: 1 }),
  limit: z.coerce.number().min(1).max(100).default(20).openapi({ example: 20 }),
});

export type StockMovementInput = z.infer<typeof stockMovementSchema>;
export type StockTransferInput = z.infer<typeof stockTransferSchema>;
export type CreatePurchaseOrderInput = z.infer<
  typeof createPurchaseOrderSchema
>;
export type ReceivePurchaseOrderInput = z.infer<
  typeof receivePurchaseOrderSchema
>;
export type InventoryQueryInput = z.infer<typeof inventoryQuerySchema>;
