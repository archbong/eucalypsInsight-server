import { prisma } from "@lib/prisma";
import { auditService } from "@v1/system/audit/audit.service";
import { Prisma } from "@prisma/client";
import type { UpdateDeliveryInput, DeliveryQueryInput } from "./delivery.validator";
import crypto from "crypto";

export const deliveryService = {

    async getDeliveries(organizationId: string, query: DeliveryQueryInput) {
        const { status, from, to, page, limit } = query;
        const skip = (page - 1) * limit;

        const where: Prisma.DeliveryWhereInput = {
            sale: { organizationId },
            ...(status     && { status }),
            ...(from || to ? {
                createdAt: {
                    ...(from && { gte: from }),
                    ...(to   && { lte: to }),
                },
            } : {}),
        };

        const [deliveries, total] = await prisma.$transaction([
            prisma.delivery.findMany({
                where,
                orderBy: { createdAt: "desc" },
                skip,
                take: limit,
                include: {
                    customer:   true,
                    assignedTo: { select: { id: true, firstName: true, lastName: true } },
                    sale:       { select: { reference: true, totalAmount: true } },
                },
            }),
            prisma.delivery.count({ where }),
        ]);

        return {
            deliveries,
            pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
        };
    },

    async getDelivery(deliveryId: string, organizationId: string) {
        const delivery = await prisma.delivery.findFirst({
            where: { id: deliveryId, sale: { organizationId } },
            include: {
                customer:   true,
                assignedTo: { select: { id: true, firstName: true, lastName: true, email: true } },
                sale: {
                    include: {
                        items:   { include: { product: true, variant: true } },
                        invoice: true,
                    },
                },
            },
        });

        if (!delivery) throw new Error("Delivery not found");
        return delivery;
    },

    async updateDelivery(
        deliveryId:     string,
        input:          UpdateDeliveryInput,
        organizationId: string,
        userId:         string
    ) {
        const delivery = await prisma.delivery.findFirst({
            where: { id: deliveryId, sale: { organizationId } },
        });

        if (!delivery) throw new Error("Delivery not found");

        // Auto-set timestamps based on status
        const statusTimestamps: Record<string, object> = {
            DISPATCHED: { dispatchedAt: new Date() },
            DELIVERED:  { deliveredAt:  new Date() },
        };

        const updated = await prisma.delivery.update({
            where: { id: deliveryId },
            data: {
                ...input,
                ...(input.status && statusTimestamps[input.status]),
                // Auto generate tracking number on dispatch
                ...(input.status === "DISPATCHED" && !delivery.trackingNumber
                    ? { trackingNumber: `TRK-${crypto.randomBytes(4).toString("hex").toUpperCase()}` }
                    : {}),
            },
        });

        await auditService.log({
            action: "UPDATED", entity: "Delivery",
            entityId: deliveryId, organizationId, userId,
            metadata: input,
        });

        return updated;
    },

    async getDeliveryStats(organizationId: string) {
        const deliveries = await prisma.delivery.groupBy({
            by:     ["status"],
            where:  { sale: { organizationId } },
            _count: { id: true },
        });

        return deliveries.reduce((acc, d) => {
            acc[d.status] = d._count.id;
            return acc;
        }, {} as Record<string, number>);
    },
};