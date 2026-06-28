"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.customerService = void 0;
const prisma_1 = require("@lib/prisma");
const audit_service_1 = require("@v1/system/audit/audit.service");
exports.customerService = {
    async createCustomer(input, organizationId, userId) {
        const customer = await prisma_1.prisma.customer.create({
            data: { ...input, organizationId },
        });
        await audit_service_1.auditService.log({
            action: "CREATED",
            entity: "Customer",
            entityId: customer.id,
            organizationId,
            userId,
        });
        return customer;
    },
    async getCustomers(organizationId, query) {
        const { search, type, status, page, limit } = query;
        const skip = (page - 1) * limit;
        const where = {
            organizationId,
            isActive: true,
            ...(type && { type }),
            ...(status && { status }),
            ...(search && {
                OR: [
                    { firstName: { contains: search, mode: "insensitive" } },
                    { lastName: { contains: search, mode: "insensitive" } },
                    { email: { contains: search, mode: "insensitive" } },
                    { phone: { contains: search, mode: "insensitive" } },
                ],
            }),
        };
        const [customers, total] = await prisma_1.prisma.$transaction([
            prisma_1.prisma.customer.findMany({
                where,
                orderBy: { createdAt: "desc" },
                skip,
                take: limit,
                include: {
                    _count: { select: { sales: true, deliveries: true } },
                },
            }),
            prisma_1.prisma.customer.count({ where }),
        ]);
        return {
            customers,
            pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
        };
    },
    async getCustomer(customerId, organizationId) {
        const customer = await prisma_1.prisma.customer.findFirst({
            where: { id: customerId, organizationId },
            include: {
                sales: {
                    orderBy: { createdAt: "desc" },
                    take: 10,
                    include: { invoice: true },
                },
                deliveries: {
                    orderBy: { createdAt: "desc" },
                    take: 10,
                },
            },
        });
        if (!customer)
            throw new Error("Customer not found");
        return customer;
    },
    async updateCustomer(customerId, input, organizationId, userId) {
        const customer = await prisma_1.prisma.customer.update({
            where: { id: customerId, organizationId },
            data: input,
        });
        await audit_service_1.auditService.log({
            action: "UPDATED",
            entity: "Customer",
            entityId: customer.id,
            organizationId,
            userId,
            metadata: input,
        });
        return customer;
    },
    async deleteCustomer(customerId, organizationId, userId) {
        await prisma_1.prisma.customer.update({
            where: { id: customerId, organizationId },
            data: { isActive: false },
        });
        await audit_service_1.auditService.log({
            action: "DELETED",
            entity: "Customer",
            entityId: customerId,
            organizationId,
            userId,
        });
    },
    // ── Customer Analytics ────────────────────────────────────────────────────
    async getCustomerStats(organizationId) {
        const [total, walkIn, registered, topCustomers] = await Promise.all([
            prisma_1.prisma.customer.count({ where: { organizationId, isActive: true } }),
            prisma_1.prisma.customer.count({ where: { organizationId, type: "WALK_IN" } }),
            prisma_1.prisma.customer.count({ where: { organizationId, type: "REGISTERED" } }),
            prisma_1.prisma.customer.findMany({
                where: { organizationId },
                include: {
                    sales: { select: { totalAmount: true } },
                    _count: { select: { sales: true } },
                },
                orderBy: { sales: { _count: "desc" } },
                take: 10,
            }),
        ]);
        const topCustomersWithTotal = topCustomers.map((c) => ({
            ...c,
            totalSpent: c.sales.reduce((sum, s) => sum + s.totalAmount, 0),
        }));
        return { total, walkIn, registered, topCustomers: topCustomersWithTotal };
    },
};
