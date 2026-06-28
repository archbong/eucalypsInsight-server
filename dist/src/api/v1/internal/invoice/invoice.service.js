"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.invoiceService = void 0;
const prisma_1 = require("@lib/prisma");
const audit_service_1 = require("@v1/system/audit/audit.service");
exports.invoiceService = {
    async getInvoices(organizationId, query) {
        const { status, from, to, page, limit } = query;
        const skip = (page - 1) * limit;
        const where = {
            organizationId,
            ...(status && { status }),
            ...(from || to ? {
                createdAt: {
                    ...(from && { gte: from }),
                    ...(to && { lte: to }),
                },
            } : {}),
        };
        const [invoices, total] = await prisma_1.prisma.$transaction([
            prisma_1.prisma.saleInvoice.findMany({
                where,
                orderBy: { createdAt: "desc" },
                skip,
                take: limit,
                include: {
                    sale: {
                        include: {
                            customer: true,
                            items: { include: { product: true, variant: true } },
                        },
                    },
                },
            }),
            prisma_1.prisma.saleInvoice.count({ where }),
        ]);
        return {
            invoices,
            pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
        };
    },
    async getInvoice(invoiceId, organizationId) {
        const invoice = await prisma_1.prisma.saleInvoice.findFirst({
            where: { id: invoiceId, organizationId },
            include: {
                sale: {
                    include: {
                        customer: true,
                        items: { include: { product: true, variant: true } },
                        delivery: true,
                        createdBy: { select: { id: true, firstName: true, lastName: true } },
                    },
                },
                organization: {
                    select: { id: true, name: true, slug: true, logoUrl: true },
                },
            },
        });
        if (!invoice)
            throw new Error("Invoice not found");
        return invoice;
    },
    async updateInvoice(invoiceId, input, organizationId, userId) {
        const invoice = await prisma_1.prisma.saleInvoice.findFirst({
            where: { id: invoiceId, organizationId },
        });
        if (!invoice)
            throw new Error("Invoice not found");
        const updated = await prisma_1.prisma.saleInvoice.update({
            where: { id: invoiceId },
            data: input,
        });
        await audit_service_1.auditService.log({
            action: "UPDATED", entity: "SaleInvoice",
            entityId: invoiceId, organizationId, userId,
            metadata: input,
        });
        return updated;
    },
    async getInvoiceStats(organizationId) {
        const [total, paid, unpaid, overdue] = await Promise.all([
            prisma_1.prisma.saleInvoice.count({ where: { organizationId } }),
            prisma_1.prisma.saleInvoice.count({ where: { organizationId, status: "PAID" } }),
            prisma_1.prisma.saleInvoice.count({ where: { organizationId, status: "ISSUED" } }),
            prisma_1.prisma.saleInvoice.count({
                where: {
                    organizationId,
                    status: "ISSUED",
                    dueDate: { lt: new Date() },
                },
            }),
        ]);
        return { total, paid, unpaid, overdue };
    },
};
