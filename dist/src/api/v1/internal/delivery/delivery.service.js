"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deliveryService = void 0;
const prisma_1 = require("@lib/prisma");
const audit_service_1 = require("@v1/system/audit/audit.service");
const crypto_1 = __importDefault(require("crypto"));
exports.deliveryService = {
    async getDeliveries(organizationId, query) {
        const { status, from, to, page, limit } = query;
        const skip = (page - 1) * limit;
        const where = {
            sale: { organizationId },
            ...(status && { status }),
            ...(from || to ? {
                createdAt: {
                    ...(from && { gte: from }),
                    ...(to && { lte: to }),
                },
            } : {}),
        };
        const [deliveries, total] = await prisma_1.prisma.$transaction([
            prisma_1.prisma.delivery.findMany({
                where,
                orderBy: { createdAt: "desc" },
                skip,
                take: limit,
                include: {
                    customer: true,
                    assignedTo: { select: { id: true, firstName: true, lastName: true } },
                    sale: { select: { reference: true, totalAmount: true } },
                },
            }),
            prisma_1.prisma.delivery.count({ where }),
        ]);
        return {
            deliveries,
            pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
        };
    },
    async getDelivery(deliveryId, organizationId) {
        const delivery = await prisma_1.prisma.delivery.findFirst({
            where: { id: deliveryId, sale: { organizationId } },
            include: {
                customer: true,
                assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } },
                sale: {
                    include: {
                        items: { include: { product: true, variant: true } },
                        invoice: true,
                    },
                },
            },
        });
        if (!delivery)
            throw new Error("Delivery not found");
        return delivery;
    },
    async updateDelivery(deliveryId, input, organizationId, userId) {
        const delivery = await prisma_1.prisma.delivery.findFirst({
            where: { id: deliveryId, sale: { organizationId } },
        });
        if (!delivery)
            throw new Error("Delivery not found");
        // Auto-set timestamps based on status
        const statusTimestamps = {
            DISPATCHED: { dispatchedAt: new Date() },
            DELIVERED: { deliveredAt: new Date() },
        };
        const updated = await prisma_1.prisma.delivery.update({
            where: { id: deliveryId },
            data: {
                ...input,
                ...(input.status && statusTimestamps[input.status]),
                // Auto generate tracking number on dispatch
                ...(input.status === "DISPATCHED" && !delivery.trackingNumber
                    ? { trackingNumber: `TRK-${crypto_1.default.randomBytes(4).toString("hex").toUpperCase()}` }
                    : {}),
            },
        });
        await audit_service_1.auditService.log({
            action: "UPDATED", entity: "Delivery",
            entityId: deliveryId, organizationId, userId,
            metadata: input,
        });
        return updated;
    },
    async getDeliveryStats(organizationId) {
        const deliveries = await prisma_1.prisma.delivery.groupBy({
            by: ["status"],
            where: { sale: { organizationId } },
            _count: { id: true },
        });
        return deliveries.reduce((acc, d) => {
            acc[d.status] = d._count.id;
            return acc;
        }, {});
    },
};
