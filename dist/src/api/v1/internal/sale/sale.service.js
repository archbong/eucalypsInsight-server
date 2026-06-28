"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.saleService = void 0;
const prisma_1 = require("@lib/prisma");
const audit_service_1 = require("@v1/system/audit/audit.service");
const event_bus_1 = require("src/events/core/event.bus");
const logger_1 = __importDefault(require("@lib/logger"));
const client_1 = require("@prisma/client");
// ── Generate sequential invoice number ───────────────────────────────────────
const generateInvoiceNumber = async (organizationId) => {
    const count = await prisma_1.prisma.saleInvoice.count({ where: { organizationId } });
    return `INV-${String(count + 1).padStart(4, "0")}`;
};
// ── Generate sale reference ───────────────────────────────────────────────────
const generateSaleReference = () => `SALE-${Date.now()}`;
exports.saleService = {
    // ── Create Sale ───────────────────────────────────────────────────────────
    async createSale(input, organizationId, userId) {
        const warehouse = await prisma_1.prisma.warehouse.findUnique({
            where: { organizationId },
        });
        if (!warehouse)
            throw new Error("Warehouse not found. Please set up a warehouse first.");
        // Validate stock availability for all items
        for (const item of input.items) {
            const inventory = await prisma_1.prisma.inventory.findUnique({
                where: {
                    warehouseId_productId_variantId: {
                        warehouseId: warehouse.id,
                        productId: item.productId,
                        variantId: item.variantId,
                    },
                },
            });
            if (!inventory || inventory.quantity < item.quantity) {
                const product = await prisma_1.prisma.product.findUnique({
                    where: { id: item.productId },
                });
                throw new Error(`Insufficient stock for product: ${product?.name ?? item.productId}`);
            }
        }
        // Calculate totals
        const subTotal = input.items.reduce((sum, item) => sum + item.quantity * item.unitPrice - item.discountAmount, 0);
        const discountAmount = input.discount ?? 0;
        const taxAmount = input.tax ?? 0;
        const totalAmount = subTotal - discountAmount + taxAmount;
        const amountPaid = input.amountPaid ?? 0;
        const balanceDue = totalAmount - amountPaid;
        const paymentStatus = amountPaid <= 0 ? "UNPAID" : balanceDue <= 0 ? "PAID" : "PARTIAL";
        const reference = generateSaleReference();
        const invoiceNumber = await generateInvoiceNumber(organizationId);
        // Create sale, items, inventory movements, invoice and delivery atomically
        const sale = await prisma_1.prisma.$transaction(async (tx) => {
            const newSale = await tx.sale.create({
                data: {
                    reference,
                    organizationId,
                    warehouseId: warehouse.id,
                    createdById: userId,
                    customerId: input.customerId,
                    paymentMethod: input.paymentMethod,
                    paymentStatus,
                    subTotal,
                    discountAmount,
                    taxAmount,
                    totalAmount,
                    amountPaid,
                    balanceDue,
                    items: {
                        create: input.items.map((item) => ({
                            productId: item.productId,
                            quantity: item.quantity,
                            unitPrice: item.unitPrice,
                            discountAmount: item.discountAmount,
                            totalAmount: item.quantity * item.unitPrice - item.discountAmount,
                            ...(item.variantId && { variantId: item.variantId }),
                        })),
                    },
                },
                include: {
                    items: true,
                },
            });
            logger_1.default.info({
                type: "sale_created_event",
                organizationId,
                saleId: newSale.id,
                eventType: "SALE.CREATED",
            }, `Emitting SALE.CREATED event for organization ${organizationId}, sale ${newSale.id}`);
            // Publish event for inventory deduction, invoice generation, and delivery creation
            await event_bus_1.eventBus.emit({
                type: "SALE.CREATED",
                organizationId,
                data: {
                    saleId: newSale.id,
                    userId,
                    reference: newSale.reference,
                    items: newSale.items,
                    invoiceNumber,
                    paymentStatus,
                    customerId: input.customerId,
                    delivery: input.delivery,
                },
            });
            return newSale;
        });
        await audit_service_1.auditService.log({
            action: "CREATED",
            entity: "Sale",
            entityId: sale.id,
            organizationId,
            userId,
            metadata: { reference, totalAmount, itemCount: input.items.length },
        });
        // Return full sale with invoice and delivery
        return prisma_1.prisma.sale.findUnique({
            where: { id: sale.id },
            include: {
                items: { include: { product: true, variant: true } },
                invoice: true,
                delivery: true,
                customer: true,
            },
        });
    },
    // ── Get Sales ─────────────────────────────────────────────────────────────
    async getSales(organizationId, query) {
        const { status, paymentStatus, customerId, from, to, page, limit } = query;
        const skip = (page - 1) * limit;
        const where = {
            organizationId,
            ...(status && { status }),
            ...(paymentStatus && { paymentStatus }),
            ...(customerId && { customerId }),
            ...(from || to
                ? {
                    createdAt: {
                        ...(from && { gte: from }),
                        ...(to && { lte: to }),
                    },
                }
                : {}),
        };
        const [sales, total] = await prisma_1.prisma.$transaction([
            prisma_1.prisma.sale.findMany({
                where,
                orderBy: { createdAt: "desc" },
                skip,
                take: limit,
                include: {
                    customer: true,
                    invoice: true,
                    delivery: { select: { status: true, trackingNumber: true } },
                    _count: { select: { items: true } },
                },
            }),
            prisma_1.prisma.sale.count({ where }),
        ]);
        return {
            sales,
            pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
        };
    },
    // ── Get Single Sale ───────────────────────────────────────────────────────
    async getSale(saleId, organizationId) {
        const sale = await prisma_1.prisma.sale.findFirst({
            where: { id: saleId, organizationId },
            include: {
                items: { include: { product: true, variant: true } },
                invoice: true,
                delivery: true,
                customer: true,
                createdBy: {
                    select: { id: true, firstName: true, lastName: true, email: true },
                },
            },
        });
        if (!sale)
            throw new Error("Sale not found");
        return sale;
    },
    // ── Update Sale Status ────────────────────────────────────────────────────
    async updateSaleStatus(saleId, input, organizationId, userId) {
        const sale = await prisma_1.prisma.sale.findFirst({
            where: { id: saleId, organizationId },
        });
        if (!sale)
            throw new Error("Sale not found");
        const updated = await prisma_1.prisma.sale.update({
            where: { id: saleId },
            data: { status: input.status },
        });
        await audit_service_1.auditService.log({
            action: "UPDATED",
            entity: "Sale",
            entityId: saleId,
            organizationId,
            userId,
            metadata: { status: input.status },
        });
        return updated;
    },
    // ── Update Payment ────────────────────────────────────────────────────────
    async updatePayment(saleId, input, organizationId, userId) {
        const sale = await prisma_1.prisma.sale.findFirst({
            where: { id: saleId, organizationId },
        });
        if (!sale)
            throw new Error("Sale not found");
        const newAmountPaid = sale.amountPaid + input.amountPaid;
        const balanceDue = sale.totalAmount - newAmountPaid;
        const paymentStatus = newAmountPaid <= 0 ? "UNPAID" : balanceDue <= 0 ? "PAID" : "PARTIAL";
        const [updatedSale] = await prisma_1.prisma.$transaction([
            prisma_1.prisma.sale.update({
                where: { id: saleId },
                data: {
                    amountPaid: newAmountPaid,
                    balanceDue: Math.max(0, balanceDue),
                    paymentStatus,
                    paymentMethod: input.paymentMethod,
                    status: paymentStatus === "PAID" ? client_1.SaleStatus.COMPLETED : sale.status,
                },
            }),
            // Update invoice status if fully paid
            ...(paymentStatus === "PAID"
                ? [
                    prisma_1.prisma.saleInvoice.update({
                        where: { saleId },
                        data: { status: client_1.InvoiceStatus.PAID },
                    }),
                ]
                : []),
        ]);
        await audit_service_1.auditService.log({
            action: "UPDATED",
            entity: "Sale",
            entityId: saleId,
            organizationId,
            userId,
            metadata: { payment: input.amountPaid, paymentStatus, balanceDue },
        });
        return updatedSale;
    },
    // ── Cancel Sale ───────────────────────────────────────────────────────────
    async cancelSale(saleId, organizationId, userId) {
        const sale = await prisma_1.prisma.sale.findFirst({
            where: { id: saleId, organizationId },
            include: { items: true },
        });
        if (!sale)
            throw new Error("Sale not found");
        if (sale.status === client_1.SaleStatus.CANCELLED)
            throw new Error("Sale is already cancelled");
        const warehouse = await prisma_1.prisma.warehouse.findUnique({
            where: { organizationId },
        });
        if (!warehouse)
            throw new Error("Warehouse not found");
        // Restore inventory and cancel sale atomically
        await prisma_1.prisma.$transaction(async (tx) => {
            for (const item of sale.items) {
                const inventory = await tx.inventory.update({
                    where: {
                        warehouseId_productId_variantId: {
                            warehouseId: warehouse.id,
                            productId: item.productId,
                            variantId: item.variantId,
                        },
                    },
                    data: { quantity: { increment: item.quantity } },
                });
                await tx.inventoryMovement.create({
                    data: {
                        inventoryId: inventory.id,
                        type: client_1.InventoryMovementType.RETURN,
                        quantity: item.quantity,
                        note: `Cancelled sale: ${sale.reference}`,
                        reference: sale.reference,
                        createdById: userId,
                    },
                });
            }
            await tx.sale.update({
                where: { id: saleId },
                data: { status: client_1.SaleStatus.CANCELLED },
            });
            await tx.saleInvoice.update({
                where: { saleId },
                data: { status: client_1.InvoiceStatus.CANCELLED },
            });
        });
        await audit_service_1.auditService.log({
            action: "UPDATED",
            entity: "Sale",
            entityId: saleId,
            organizationId,
            userId,
            metadata: { action: "cancelled" },
        });
        return { message: "Sale cancelled and inventory restored" };
    },
    // ── Sales Analytics ───────────────────────────────────────────────────────
    async getSalesStats(organizationId) {
        const today = new Date();
        const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
        const [totalSales, totalRevenue, monthlySales, monthlyRevenue, salesByPaymentMethod, salesByStatus,] = await Promise.all([
            prisma_1.prisma.sale.count({ where: { organizationId } }),
            prisma_1.prisma.sale.aggregate({
                where: { organizationId, status: { not: client_1.SaleStatus.CANCELLED } },
                _sum: { totalAmount: true },
            }),
            prisma_1.prisma.sale.count({
                where: { organizationId, createdAt: { gte: thisMonth } },
            }),
            prisma_1.prisma.sale.aggregate({
                where: {
                    organizationId,
                    createdAt: { gte: thisMonth },
                    status: { not: client_1.SaleStatus.CANCELLED },
                },
                _sum: { totalAmount: true },
            }),
            prisma_1.prisma.sale.groupBy({
                by: ["paymentMethod"],
                where: { organizationId },
                _count: { id: true },
                _sum: { totalAmount: true },
            }),
            prisma_1.prisma.sale.groupBy({
                by: ["status"],
                where: { organizationId },
                _count: { id: true },
            }),
        ]);
        return {
            totalSales,
            totalRevenue: totalRevenue._sum.totalAmount ?? 0,
            monthlySales,
            monthlyRevenue: monthlyRevenue._sum.totalAmount ?? 0,
            salesByPaymentMethod,
            salesByStatus,
        };
    },
};
