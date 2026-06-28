"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.warehouseService = void 0;
const prisma_1 = require("@lib/prisma");
const audit_service_1 = require("@v1/system/audit/audit.service");
exports.warehouseService = {
    async createWarehouse(input, organizationId, userId) {
        const existing = await prisma_1.prisma.warehouse.findUnique({ where: { organizationId } });
        if (existing)
            throw new Error("This organization already has a warehouse");
        const warehouse = await prisma_1.prisma.warehouse.create({
            data: { ...input, organizationId },
        });
        await audit_service_1.auditService.log({
            action: "CREATED", entity: "Warehouse",
            entityId: warehouse.id, organizationId, userId,
        });
        return warehouse;
    },
    async getWarehouse(organizationId) {
        const warehouse = await prisma_1.prisma.warehouse.findUnique({
            where: { organizationId },
            include: {
                inventory: {
                    include: { product: true, variant: true },
                },
                purchaseOrders: {
                    orderBy: { createdAt: "desc" },
                    take: 5,
                },
            },
        });
        if (!warehouse)
            throw new Error("Warehouse not found");
        return warehouse;
    },
    async updateWarehouse(organizationId, input, userId) {
        const warehouse = await prisma_1.prisma.warehouse.findUnique({ where: { organizationId } });
        if (!warehouse)
            throw new Error("Warehouse not found");
        const updated = await prisma_1.prisma.warehouse.update({
            where: { organizationId },
            data: input,
        });
        await audit_service_1.auditService.log({
            action: "UPDATED", entity: "Warehouse",
            entityId: warehouse.id, organizationId, userId,
            metadata: input,
        });
        return updated;
    },
    // ── Warehouse Analytics ───────────────────────────────────────────────────
    async getWarehouseStats(organizationId) {
        const warehouse = await prisma_1.prisma.warehouse.findUnique({ where: { organizationId } });
        if (!warehouse)
            throw new Error("Warehouse not found");
        const [totalProducts, totalInventoryValue, lowStockItems, recentMovements,] = await Promise.all([
            prisma_1.prisma.inventory.count({ where: { warehouseId: warehouse.id } }),
            prisma_1.prisma.inventory.findMany({
                where: { warehouseId: warehouse.id },
                include: { product: true, variant: true },
            }).then((items) => items.reduce((sum, item) => {
                const price = item.variant?.costPrice ?? item.product.costPrice;
                return sum + item.quantity * price;
            }, 0)),
            prisma_1.prisma.inventory.findMany({
                where: {
                    warehouseId: warehouse.id,
                    quantity: { lte: prisma_1.prisma.inventory.fields.lowStockAlert },
                },
                include: { product: true, variant: true },
            }).catch(() => []), // fallback — raw query below handles this
            prisma_1.prisma.inventoryMovement.findMany({
                where: { inventory: { warehouseId: warehouse.id } },
                orderBy: { createdAt: "desc" },
                take: 10,
                include: { inventory: { include: { product: true } }, createdBy: true },
            }),
        ]);
        // Low stock — using raw for field comparison
        const lowStock = await prisma_1.prisma.$queryRaw `
            SELECT i.*, p.name as product_name
            FROM inventories i
            JOIN products p ON p.id = i."productId"
            WHERE i."warehouseId" = ${warehouse.id}
            AND i.quantity <= i."lowStockAlert"
        `;
        return {
            totalProducts,
            totalInventoryValue,
            lowStockCount: lowStock.length,
            lowStockItems: lowStock,
            recentMovements,
        };
    },
};
