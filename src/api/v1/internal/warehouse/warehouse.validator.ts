import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import { InventoryValuationMethod } from "@prisma/client";
extendZodWithOpenApi(z);

export const createWarehouseSchema = z.object({
  name: z
    .string()
    .min(1, "Warehouse name is required")
    .openapi({ example: "Main Warehouse" }),
  address: z.string().optional().openapi({ example: "123 Industrial Street" }),
  city: z.string().optional().openapi({ example: "San Francisco" }),
  state: z.string().optional().openapi({ example: "CA" }),
  country: z.string().default("Nigeria").openapi({ example: "USA" }),
  phone: z.string().optional().openapi({ example: "+1-555-123-4567" }),
  email: z.email().optional().openapi({ example: "warehouse@example.com" }),
  valuationMethod: z
    .enum(InventoryValuationMethod)
    .default("AVERAGE_COST")
    .openapi({ example: "AVERAGE_COST" }),
});

export const updateWarehouseSchema = createWarehouseSchema.partial();

export type CreateWarehouseInput = z.infer<typeof createWarehouseSchema>;
export type UpdateWarehouseInput = z.infer<typeof updateWarehouseSchema>;
