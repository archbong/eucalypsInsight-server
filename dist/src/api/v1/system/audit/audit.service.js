"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.auditService = void 0;
const prisma_1 = require("@lib/prisma");
const client_1 = require("@prisma/client");
exports.auditService = {
    async log(params) {
        return prisma_1.prisma.auditLog.create({
            data: {
                action: params.action,
                entity: params.entity,
                entityId: params.entityId,
                metadata: params.metadata ?? client_1.Prisma.JsonNull,
                ipAddress: params.ipAddress,
                organizationId: params.organizationId,
                userId: params.userId,
            },
        });
    },
    async getOrgLogs(organizationId, filters = {}) {
        const page = filters.page ?? 1;
        const limit = filters.limit ?? 20;
        const skip = (page - 1) * limit;
        const where = {
            organizationId,
            ...(filters.action && { action: filters.action }),
            ...(filters.entity && { entity: filters.entity }),
            ...(filters.userId && { userId: filters.userId }),
            ...(filters.from || filters.to
                ? {
                    createdAt: {
                        ...(filters.from && { gte: filters.from }),
                        ...(filters.to && { lte: filters.to }),
                    },
                }
                : {}),
        };
        const [logs, total] = await prisma_1.prisma.$transaction([
            prisma_1.prisma.auditLog.findMany({
                where,
                orderBy: { createdAt: "desc" },
                skip,
                take: limit,
                include: {
                    user: {
                        select: {
                            id: true,
                            email: true,
                            firstName: true,
                            lastName: true,
                        },
                    },
                },
            }),
            prisma_1.prisma.auditLog.count({ where }),
        ]);
        return {
            logs,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            },
        };
    },
    async getLog(id, organizationId) {
        const log = await prisma_1.prisma.auditLog.findFirst({
            where: { id, organizationId },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                    },
                },
            },
        });
        if (!log)
            throw new Error("Audit log not found");
        return log;
    }
};
