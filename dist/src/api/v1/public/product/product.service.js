"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.productService = void 0;
const prisma_1 = require("@lib/prisma");
const audit_service_1 = require("@v1/system/audit/audit.service");
exports.productService = {
    // ── Categories ────────────────────────────────────────────────────────────
    async createCategory(input, organizationId, userId) {
        const category = await prisma_1.prisma.category.create({
            data: { ...input, organizationId },
        });
        await audit_service_1.auditService.log({
            action: "CREATED", entity: "Category",
            entityId: category.id, organizationId, userId,
        });
        return category;
    },
    async getCategories(organizationId) {
        return prisma_1.prisma.category.findMany({
            where: { organizationId, parentId: null }, // top-level only
            include: { children: true, products: { select: { id: true } } },
            orderBy: { name: "asc" },
        });
    },
    // ── Suppliers ─────────────────────────────────────────────────────────────
    async createSupplier(input, organizationId, userId) {
        const supplier = await prisma_1.prisma.supplier.create({
            data: { ...input, organizationId },
        });
        await audit_service_1.auditService.log({
            action: "CREATED", entity: "Supplier",
            entityId: supplier.id, organizationId, userId,
        });
        return supplier;
    },
    async getSuppliers(organizationId) {
        return prisma_1.prisma.supplier.findMany({
            where: { organizationId, isActive: true },
            include: { products: { select: { id: true } }, purchaseOrders: { select: { id: true } } },
            orderBy: { name: "asc" },
        });
    },
    // ── Products ──────────────────────────────────────────────────────────────
    async createProduct(input, organizationId, userId) {
        const { variants, media, ...productData } = input;
        const product = await prisma_1.prisma.product.create({
            data: {
                ...productData,
                organizationId,
                variants: variants
                    ? { create: variants }
                    : undefined,
                media: media
                    ? { create: media }
                    : undefined,
            },
            include: { variants: true, media: true, category: true, supplier: true },
        });
        await audit_service_1.auditService.log({
            action: "CREATED", entity: "Product",
            entityId: product.id, organizationId, userId,
            metadata: { name: product.name, sku: product.sku },
        });
        return product;
    },
    async getProducts(organizationId, query) {
        const { search, categoryId, supplierId, isActive, page, limit } = query;
        const skip = (page - 1) * limit;
        const where = {
            organizationId,
            ...(isActive !== undefined && { isActive }),
            ...(categoryId && { categoryId }),
            ...(supplierId && { supplierId }),
            ...(search && {
                OR: [
                    { name: { contains: search, mode: "insensitive" } },
                    { sku: { contains: search, mode: "insensitive" } },
                    { barcode: { contains: search, mode: "insensitive" } },
                ],
            }),
        };
        const [products, total] = await prisma_1.prisma.$transaction([
            prisma_1.prisma.product.findMany({
                where,
                include: {
                    category: true,
                    supplier: true,
                    variants: true,
                    media: { where: { isPrimary: true }, take: 1 },
                    inventory: {
                        select: { quantity: true, lowStockAlert: true },
                    },
                },
                orderBy: { createdAt: "desc" },
                skip,
                take: limit,
            }),
            prisma_1.prisma.product.count({ where }),
        ]);
        return {
            products,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
        };
    },
    async getProduct(productId, organizationId) {
        const product = await prisma_1.prisma.product.findFirst({
            where: { id: productId, organizationId },
            include: {
                category: true,
                supplier: true,
                variants: true,
                media: true,
                inventory: {
                    include: { warehouse: true, movements: { orderBy: { createdAt: "desc" }, take: 10 } },
                },
            },
        });
        if (!product)
            throw new Error("Product not found");
        return product;
    },
    async updateProduct(productId, input, organizationId, userId) {
        const { variants, media, ...productData } = input;
        const product = await prisma_1.prisma.product.update({
            where: { id: productId },
            data: productData,
            include: { variants: true, media: true },
        });
        await audit_service_1.auditService.log({
            action: "UPDATED", entity: "Product",
            entityId: product.id, organizationId, userId,
            metadata: productData,
        });
        return product;
    },
    async deleteProduct(productId, organizationId, userId) {
        await prisma_1.prisma.product.update({
            where: { id: productId },
            data: { isActive: false },
        });
        await audit_service_1.auditService.log({
            action: "DELETED", entity: "Product",
            entityId: productId, organizationId, userId,
        });
    },
    // ── Product Analytics ─────────────────────────────────────────────────────
    async getProductStats(organizationId) {
        const [total, active, byCategory, topProducts] = await Promise.all([
            prisma_1.prisma.product.count({ where: { organizationId } }),
            prisma_1.prisma.product.count({ where: { organizationId, isActive: true } }),
            prisma_1.prisma.category.findMany({
                where: { organizationId },
                include: { _count: { select: { products: true } } },
            }),
            prisma_1.prisma.product.findMany({
                where: { organizationId },
                include: {
                    inventory: { select: { quantity: true } },
                    _count: { select: { purchaseOrderItems: true } },
                },
                orderBy: { purchaseOrderItems: { _count: "desc" } },
                take: 10,
            }),
        ]);
        return { total, active, inactive: total - active, byCategory, topProducts };
    },
};
