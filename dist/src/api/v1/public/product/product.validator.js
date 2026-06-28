"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.productQuerySchema = exports.createSupplierSchema = exports.createCategorySchema = exports.updateProductSchema = exports.createProductSchema = void 0;
const zod_1 = require("zod");
exports.createProductSchema = zod_1.z.object({
    name: zod_1.z
        .string()
        .min(1, "Product name is required")
        .openapi({ example: "Premium Laptop" }),
    description: zod_1.z.string().optional().openapi({
        example: "High-performance laptop with 16GB RAM and 512GB SSD",
    }),
    sku: zod_1.z.string().optional().openapi({ example: "LAPTOP-PRO-001" }),
    barcode: zod_1.z.string().optional().openapi({ example: "123456789012" }),
    unit: zod_1.z.string().default("piece").openapi({ example: "piece" }),
    costPrice: zod_1.z.number().min(0).default(0).openapi({ example: 899.99 }),
    sellingPrice: zod_1.z.number().min(0).default(0).openapi({ example: 1299.99 }),
    taxRate: zod_1.z.number().min(0).max(100).optional().openapi({ example: 7.5 }),
    categoryId: zod_1.z.string().optional().openapi({ example: "cat_123456" }),
    supplierId: zod_1.z.string().optional().openapi({ example: "sup_123456" }),
    variants: zod_1.z
        .array(zod_1.z.object({
        name: zod_1.z.string().openapi({ example: "16GB RAM / 512GB SSD" }),
        sku: zod_1.z.string().optional().openapi({ example: "LAPTOP-PRO-001-V1" }),
        barcode: zod_1.z.string().optional().openapi({ example: "123456789013" }),
        costPrice: zod_1.z.number().min(0).default(0).openapi({ example: 899.99 }),
        sellingPrice: zod_1.z
            .number()
            .min(0)
            .default(0)
            .openapi({ example: 1299.99 }),
        attributes: zod_1.z.record(zod_1.z.string(), zod_1.z.string()).openapi({
            example: { RAM: "16GB", Storage: "512GB SSD", Color: "Space Gray" },
        }),
    }))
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
    media: zod_1.z
        .array(zod_1.z.object({
        url: zod_1.z
            .url()
            .openapi({ example: "https://example.com/images/laptop.jpg" }),
        type: zod_1.z.string().default("image").openapi({ example: "image" }),
        isPrimary: zod_1.z.boolean().default(false).openapi({ example: true }),
    }))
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
exports.updateProductSchema = exports.createProductSchema.partial();
exports.createCategorySchema = zod_1.z.object({
    name: zod_1.z
        .string()
        .min(1, "Category name is required")
        .openapi({ example: "Electronics" }),
    description: zod_1.z
        .string()
        .optional()
        .openapi({ example: "Electronic devices and accessories" }),
    parentId: zod_1.z.string().optional().openapi({ example: "cat_123456" }),
});
exports.createSupplierSchema = zod_1.z.object({
    name: zod_1.z
        .string()
        .min(1, "Supplier name is required")
        .openapi({ example: "Tech Supplies Inc." }),
    email: zod_1.z.email().optional().openapi({ example: "contact@techsupplies.com" }),
    phone: zod_1.z.string().optional().openapi({ example: "+1-555-123-4567" }),
    address: zod_1.z.string().optional().openapi({ example: "123 Tech Street" }),
    city: zod_1.z.string().optional().openapi({ example: "San Francisco" }),
    state: zod_1.z.string().optional().openapi({ example: "CA" }),
    contactName: zod_1.z.string().optional().openapi({ example: "John Smith" }),
    notes: zod_1.z
        .string()
        .optional()
        .openapi({ example: "Primary supplier for electronics" }),
});
exports.productQuerySchema = zod_1.z.object({
    search: zod_1.z.string().optional().openapi({ example: "laptop" }),
    categoryId: zod_1.z.string().optional().openapi({ example: "cat_123456" }),
    supplierId: zod_1.z.string().optional().openapi({ example: "sup_123456" }),
    isActive: zod_1.z.coerce.boolean().optional().openapi({ example: true }),
    page: zod_1.z.coerce.number().min(1).default(1).openapi({ example: 1 }),
    limit: zod_1.z.coerce.number().min(1).max(100).default(20).openapi({ example: 20 }),
});
