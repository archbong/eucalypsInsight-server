"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.inventoryService = void 0;
const prisma_1 = require("@lib/prisma");
const audit_service_1 = require("@v1/system/audit/audit.service");
const client_1 = require("@prisma/client");
const uuid_1 = require("uuid");
// ── Helper to build the compound unique key cleanly ──────────────────────────
const inventoryKey = (warehouseId, productId, variantId) => ({
    warehouseId_productId_variantId: {
        warehouseId,
        productId,
        variantId: variantId,
    },
});
exports.inventoryService = {
    // ── Get Inventory
    async getInventory(organizationId, query) {
        const warehouse = await prisma_1.prisma.warehouse.findUnique({
            where: { organizationId },
        });
        if (!warehouse)
            throw new Error("Warehouse not found");
        const { productId, lowStock, page, limit } = query;
        const skip = (page - 1) * limit;
        const where = {
            warehouseId: warehouse.id,
            ...(productId && { productId }),
        };
        const [items, total] = await prisma_1.prisma.$transaction([
            prisma_1.prisma.inventory.findMany({
                where,
                include: {
                    product: {
                        include: {
                            category: true,
                            supplier: true,
                            media: { where: { isPrimary: true }, take: 1 },
                        },
                    },
                    variant: true,
                },
                orderBy: { updatedAt: "desc" },
                skip,
                take: limit,
            }),
            prisma_1.prisma.inventory.count({ where }),
        ]);
        const filtered = lowStock
            ? items.filter((i) => i.quantity <= i.lowStockAlert)
            : items;
        return {
            inventory: filtered,
            pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
        };
    },
    // ── Record Stock Movement
    async recordMovement(input, organizationId, userId) {
        const warehouse = await prisma_1.prisma.warehouse.findUnique({
            where: { organizationId },
        });
        if (!warehouse)
            throw new Error("Warehouse not found");
        // Upsert inventory record
        const inventory = await prisma_1.prisma.inventory.upsert({
            where: inventoryKey(warehouse.id, input.productId, input.variantId),
            update: {},
            create: {
                warehouseId: warehouse.id,
                productId: input.productId,
                variantId: input.variantId,
                quantity: 0,
            },
        });
        // Calculate new quantity
        const isDeduction = input.type === client_1.InventoryMovementType.STOCK_OUT ||
            input.type === client_1.InventoryMovementType.TRANSFER;
        const newQty = isDeduction
            ? inventory.quantity - input.quantity
            : inventory.quantity + input.quantity;
        if (newQty < 0)
            throw new Error("Insufficient stock for this operation");
        // Update inventory and create movement in a transaction
        const [updatedInventory, movement] = await prisma_1.prisma.$transaction([
            prisma_1.prisma.inventory.update({
                where: { id: inventory.id },
                data: { quantity: newQty },
            }),
            prisma_1.prisma.inventoryMovement.create({
                data: {
                    inventoryId: inventory.id,
                    type: input.type,
                    quantity: input.quantity,
                    costPrice: input.costPrice,
                    note: input.note,
                    reference: input.reference,
                    createdById: userId,
                },
            }),
        ]);
        await audit_service_1.auditService.log({
            action: "UPDATED",
            entity: "Inventory",
            entityId: inventory.id,
            organizationId,
            userId,
            metadata: { type: input.type, quantity: input.quantity, newQty },
        });
        return { inventory: updatedInventory, movement };
    },
    // ── Stock Transfer
    async createStockTransfer(input, organizationId, userId) {
        const fromWarehouse = await prisma_1.prisma.warehouse.findUnique({
            where: { organizationId },
        });
        if (!fromWarehouse)
            throw new Error("Source warehouse not found");
        const toWarehouse = await prisma_1.prisma.warehouse.findUnique({
            where: { id: input.toWarehouseId },
        });
        if (!toWarehouse)
            throw new Error("Destination warehouse not found");
        // Validate stock availability
        for (const item of input.items) {
            const inv = await prisma_1.prisma.inventory.findUnique({
                where: {
                    warehouseId_productId_variantId: {
                        warehouseId: fromWarehouse.id,
                        productId: item.productId,
                        variantId: item.variantId,
                    },
                },
            });
            if (!inv || inv.quantity < item.quantity) {
                throw new Error(`Insufficient stock for product ${item.productId}`);
            }
        }
        const transfer = await prisma_1.prisma.stockTransfer.create({
            data: {
                fromWarehouseId: fromWarehouse.id,
                toWarehouseId: input.toWarehouseId,
                reference: input.reference || `ST-${(0, uuid_1.v4)().slice(0, 8).toUpperCase()}`,
                note: input.note,
                createdById: userId,
                status: client_1.StockTransferStatus.PENDING,
                items: {
                    create: input.items.map((item) => ({
                        productId: item.productId,
                        variantId: item.variantId,
                        quantity: item.quantity,
                    })),
                },
            },
            include: { items: { include: { product: true, variant: true } } },
        });
        await audit_service_1.auditService.log({
            action: "CREATED",
            entity: "StockTransfer",
            entityId: transfer.id,
            organizationId,
            userId,
            metadata: { itemCount: input.items.length },
        });
        return transfer;
    },
    // ── Complete Stock Transfer ────────────────────────────────────────────────
    async completeStockTransfer(transferId, organizationId, userId) {
        // Load transfer with fromWarehouse to verify organization ownership
        const transfer = await prisma_1.prisma.stockTransfer.findUnique({
            where: { id: transferId },
            include: { items: true, fromWarehouse: true },
        });
        if (!transfer)
            throw new Error("Transfer not found");
        if (transfer.status !== client_1.StockTransferStatus.PENDING)
            throw new Error("Transfer is not pending");
        // Verify this transfer belongs to the requesting organization
        if (transfer.fromWarehouse.organizationId !== organizationId) {
            throw new Error("Transfer does not belong to this organization");
        }
        // Deduct from source & add to destination atomically
        await prisma_1.prisma.$transaction(async (tx) => {
            for (const item of transfer.items) {
                // Deduct from source
                await tx.inventory.update({
                    where: {
                        warehouseId_productId_variantId: {
                            warehouseId: transfer.fromWarehouseId,
                            productId: item.productId,
                            variantId: item.variantId,
                        },
                    },
                    data: { quantity: { decrement: item.quantity } },
                });
                // Add to destination (upsert)
                await tx.inventory.upsert({
                    where: {
                        warehouseId_productId_variantId: {
                            warehouseId: transfer.toWarehouseId,
                            productId: item.productId,
                            variantId: item.variantId,
                        },
                    },
                    update: { quantity: { increment: item.quantity } },
                    create: {
                        warehouseId: transfer.toWarehouseId,
                        productId: item.productId,
                        variantId: item.variantId ?? undefined,
                        quantity: item.quantity,
                    },
                });
            }
            await tx.stockTransfer.update({
                where: { id: transferId },
                data: { status: client_1.StockTransferStatus.SENT },
            });
        });
        await audit_service_1.auditService.log({
            action: "UPDATED",
            entity: "StockTransfer",
            entityId: transferId,
            organizationId,
            userId,
            metadata: { status: "COMPLETED" },
        });
        return { message: "Stock transfer completed successfully" };
    },
    // ── Purchase Orders ───────────────────────────────────────────────────────
    async createPurchaseOrder(input, organizationId, userId) {
        const warehouse = await prisma_1.prisma.warehouse.findUnique({
            where: { organizationId },
        });
        if (!warehouse)
            throw new Error("Warehouse not found");
        const totalAmount = input.items.reduce((sum, i) => sum + i.quantity * i.costPrice, 0);
        const reference = `PO-${Date.now()}`;
        const po = await prisma_1.prisma.purchaseOrder.create({
            data: {
                reference,
                organizationId,
                warehouseId: warehouse.id,
                supplierId: input.supplierId,
                notes: input.notes,
                expectedAt: input.expectedAt,
                totalAmount,
                createdById: userId,
                items: {
                    create: input.items.map((item) => ({
                        productId: item.productId,
                        variantId: item.variantId,
                        quantity: item.quantity,
                        costPrice: item.costPrice,
                        totalAmount: item.quantity * item.costPrice,
                    })),
                },
            },
            include: {
                items: { include: { product: true, variant: true } },
                supplier: true,
                warehouse: true,
            },
        });
        await audit_service_1.auditService.log({
            action: "CREATED",
            entity: "PurchaseOrder",
            entityId: po.id,
            organizationId,
            userId,
            metadata: { reference, totalAmount },
        });
        return po;
    },
    async receivePurchaseOrder(poId, input, organizationId, userId) {
        const po = await prisma_1.prisma.purchaseOrder.findFirst({
            where: { id: poId, organizationId },
            include: { items: true, warehouse: true },
        });
        if (!po)
            throw new Error("Purchase order not found");
        if (po.status === client_1.PurchaseOrderStatus.CANCELLED)
            throw new Error("Purchase order is cancelled");
        if (po.status === client_1.PurchaseOrderStatus.RECEIVED)
            throw new Error("Purchase order already fully received");
        await prisma_1.prisma.$transaction(async (tx) => {
            for (const received of input.items) {
                const poItem = po.items.find((i) => i.id === received.purchaseOrderItemId);
                if (!poItem)
                    continue;
                // Update received qty on PO item
                await tx.purchaseOrderItem.update({
                    where: { id: poItem.id },
                    data: { receivedQty: { increment: received.receivedQty } },
                });
                // Add to inventory
                await tx.inventory.upsert({
                    where: {
                        warehouseId_productId_variantId: {
                            warehouseId: po.warehouseId,
                            productId: poItem.productId,
                            variantId: poItem.variantId,
                        },
                    },
                    update: { quantity: { increment: received.receivedQty } },
                    create: {
                        warehouseId: po.warehouseId,
                        productId: poItem.productId,
                        variantId: poItem.variantId,
                        quantity: received.receivedQty,
                    },
                });
                // Record movement
                const inv = await tx.inventory.findUnique({
                    where: {
                        warehouseId_productId_variantId: {
                            warehouseId: po.warehouseId,
                            productId: poItem.productId,
                            variantId: poItem.variantId,
                        },
                    },
                });
                if (inv) {
                    await tx.inventoryMovement.create({
                        data: {
                            inventoryId: inv.id,
                            type: client_1.InventoryMovementType.PURCHASE_ORDER,
                            quantity: received.receivedQty,
                            costPrice: poItem.costPrice,
                            reference: po.reference,
                            createdById: userId,
                        },
                    });
                }
            }
            // Check if fully received
            const updatedItems = await tx.purchaseOrderItem.findMany({
                where: { purchaseOrderId: poId },
            });
            const isFullyReceived = updatedItems.every((i) => i.receivedQty >= i.quantity);
            const isPartial = updatedItems.some((i) => i.receivedQty > 0);
            await tx.purchaseOrder.update({
                where: { id: poId },
                data: {
                    status: isFullyReceived
                        ? client_1.PurchaseOrderStatus.RECEIVED
                        : isPartial
                            ? client_1.PurchaseOrderStatus.PARTIAL
                            : po.status,
                },
            });
        });
        await audit_service_1.auditService.log({
            action: "UPDATED",
            entity: "PurchaseOrder",
            entityId: po.id,
            organizationId,
            userId,
            metadata: { action: "receive_items" },
        });
        return { message: "Stock received successfully" };
    },
    async getPurchaseOrders(organizationId, page = 1, limit = 10) {
        const skip = (page - 1) * limit;
        const [data, total] = await Promise.all([
            prisma_1.prisma.purchaseOrder.findMany({
                where: { organizationId },
                include: {
                    supplier: true,
                    items: { include: { product: true, variant: true } },
                },
                orderBy: { createdAt: "desc" },
                skip,
                take: limit,
            }),
            prisma_1.prisma.purchaseOrder.count({
                where: { organizationId },
            }),
        ]);
        const totalPages = Math.ceil(total / limit);
        return {
            data,
            meta: {
                total,
                page,
                limit,
                totalPages,
                hasNextPage: page < totalPages,
                hasPrevPage: page > 1,
            },
        };
    },
    // ── Inventory Valuation ───────────────────────────────────────────────────
    async getInventoryValuation(organizationId) {
        const warehouse = await prisma_1.prisma.warehouse.findUnique({
            where: { organizationId },
        });
        if (!warehouse)
            throw new Error("Warehouse not found");
        const inventories = await prisma_1.prisma.inventory.findMany({
            where: { warehouseId: warehouse.id },
            include: {
                product: true,
                variant: true,
                movements: { orderBy: { createdAt: "asc" } },
            },
        });
        const valuations = inventories.map((inv) => {
            const method = warehouse.valuationMethod;
            let value = 0;
            if (method === "AVERAGE_COST") {
                const stockIns = inv.movements.filter((m) => m.type === "STOCK_IN" || m.type === "PURCHASE_ORDER");
                const totalCost = stockIns.reduce((s, m) => s + (m.costPrice ?? 0) * m.quantity, 0);
                const totalQty = stockIns.reduce((s, m) => s + m.quantity, 0);
                const avgCost = totalQty > 0 ? totalCost / totalQty : 0;
                value = avgCost * inv.quantity;
            }
            else {
                // FIFO / LIFO — simplified
                const price = inv.variant?.costPrice ?? inv.product.costPrice;
                value = price * inv.quantity;
            }
            return {
                productId: inv.productId,
                productName: inv.product.name,
                variantName: inv.variant?.name,
                quantity: inv.quantity,
                method,
                value: parseFloat(value.toFixed(2)),
            };
        });
        const totalValue = valuations.reduce((s, v) => s + v.value, 0);
        return {
            method: warehouse.valuationMethod,
            totalValue: parseFloat(totalValue.toFixed(2)),
            breakdown: valuations,
        };
    },
};
