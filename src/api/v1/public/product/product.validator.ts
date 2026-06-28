import { z } from "zod";

export const createProductSchema = z.object({
  name: z
    .string()
    .min(1, "Product name is required")
    .openapi({ example: "Premium Laptop" }),
  description: z.string().optional().openapi({
    example: "High-performance laptop with 16GB RAM and 512GB SSD",
  }),
  sku: z.string().optional().openapi({ example: "LAPTOP-PRO-001" }),
  barcode: z.string().optional().openapi({ example: "123456789012" }),
  unit: z.string().default("piece").openapi({ example: "piece" }),
  costPrice: z.number().min(0).default(0).openapi({ example: 899.99 }),
  sellingPrice: z.number().min(0).default(0).openapi({ example: 1299.99 }),
  taxRate: z.number().min(0).max(100).optional().openapi({ example: 7.5 }),
  categoryId: z.string().optional().openapi({ example: "cat_123456" }),
  supplierId: z.string().optional().openapi({ example: "sup_123456" }),
  variants: z
    .array(
      z.object({
        name: z.string().openapi({ example: "16GB RAM / 512GB SSD" }),
        sku: z
          .string()
          .nullable()
          .optional()
          .openapi({ example: "LAPTOP-PRO-001-V1" }),
        barcode: z
          .string()
          .nullable()
          .optional()
          .openapi({ example: "123456789013" }),
        costPrice: z.number().min(0).default(0).openapi({ example: 899.99 }),
        sellingPrice: z
          .number()
          .min(0)
          .default(0)
          .openapi({ example: 1299.99 }),
        attributes: z.record(z.string(), z.string()).openapi({
          example: { RAM: "16GB", Storage: "512GB SSD", Color: "Space Gray" },
        }),
      }),
    )
    .optional()
    .openapi({
      example: [
        {
          name: "16GB RAM / 512GB SSD",
          sku: "LAPTOP-PRO-001-V1",
          costPrice: 899.99,
          sellingPrice: 1299.99,
          attributes: {
            RAM: "16GB",
            Storage: "512GB SSD",
            Color: "Space Gray",
          },
        },
      ],
    }),
  media: z
    .array(
      z.object({
        url: z
          .url()
          .openapi({ example: "https://example.com/images/laptop.jpg" }),
        type: z.string().default("image").openapi({ example: "image" }),
        isPrimary: z.boolean().default(false).openapi({ example: true }),
      }),
    )
    .optional()
    .openapi({
      example: [
        {
          url: "https://example.com/images/laptop.jpg",
          type: "image",
          isPrimary: true,
        },
      ],
    }),
});

export const updateProductSchema = createProductSchema.partial();

export const createCategorySchema = z.object({
  name: z
    .string()
    .min(1, "Category name is required")
    .openapi({ example: "Electronics" }),
  description: z
    .string()
    .optional()
    .openapi({ example: "Electronic devices and accessories" }),
  parentId: z.string().optional().openapi({ example: "cat_123456" }),
});

export const createSupplierSchema = z.object({
  name: z
    .string()
    .min(1, "Supplier name is required")
    .openapi({ example: "Tech Supplies Inc." }),
  email: z.email().optional().openapi({ example: "contact@techsupplies.com" }),
  phone: z.string().optional().openapi({ example: "+1-555-123-4567" }),
  address: z.string().optional().openapi({ example: "123 Tech Street" }),
  city: z.string().optional().openapi({ example: "San Francisco" }),
  state: z.string().optional().openapi({ example: "CA" }),
  contactName: z.string().optional().openapi({ example: "John Smith" }),
  notes: z
    .string()
    .optional()
    .openapi({ example: "Primary supplier for electronics" }),
});

export const productQuerySchema = z.object({
  search: z.string().optional().openapi({ example: "laptop" }),
  categoryId: z.string().optional().openapi({ example: "cat_123456" }),
  supplierId: z.string().optional().openapi({ example: "sup_123456" }),
  isActive: z.coerce.boolean().optional().openapi({ example: true }),
  page: z.coerce.number().min(1).default(1).openapi({ example: 1 }),
  limit: z.coerce.number().min(1).max(100).default(20).openapi({ example: 20 }),
});

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
export type CreateSupplierInput = z.infer<typeof createSupplierSchema>;
export type ProductQueryInput = z.infer<typeof productQuerySchema>;
