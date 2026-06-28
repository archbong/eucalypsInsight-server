import { prisma } from "@lib/prisma";
import { AuditAction, Prisma } from "@prisma/client";
import { LogAuditParams } from "src/types/express";

export const auditService = {
  async log(params: LogAuditParams) {
    return prisma.auditLog.create({
      data: {
        action: params.action,
        entity: params.entity,
        entityId: params.entityId,
        metadata: params.metadata ?? Prisma.JsonNull,
        ipAddress: params.ipAddress,
        organizationId: params.organizationId,
        userId: params.userId,
      },
    });
  },

  async getOrgLogs(
    organizationId: string,
    filters: {
      action?: AuditAction;
      entity?: string;
      userId?: string;
      from?: Date;
      to?: Date;
      page?: number;
      limit?: number;
    } = {},
  ) {
    const page = filters.page ?? 1;
    const limit = filters.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.AuditLogScalarWhereInput = {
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

    const [logs, total] = await prisma.$transaction([
      prisma.auditLog.findMany({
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
      prisma.auditLog.count({ where }),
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

  async getLog(id: string, organizationId: string) {
    const log = await prisma.auditLog.findFirst({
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

    if (!log) throw new Error("Audit log not found");
    return log;
  },

  /** Export audit logs — returns raw data for file generation */
  async exportLogs(
    organizationId: string,
    filters: {
      action?: AuditAction;
      entity?: string;
      userId?: string;
      from?: Date;
      to?: Date;
      format?: "csv" | "pdf" | "excel";
    } = {},
  ) {
    const where: Prisma.AuditLogScalarWhereInput = {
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

    const logs = await prisma.auditLog.findMany({
      where,
      orderBy: { createdAt: "desc" },
      include: {
        user: {
          select: { id: true, email: true, firstName: true, lastName: true },
        },
      },
    });

    return { logs, format: filters.format || "csv" };
  },
};
