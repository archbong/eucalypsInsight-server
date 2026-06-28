import { prisma } from "@lib/prisma";
import { auditService } from "@v1/system/audit/audit.service";
import { Prisma } from "@prisma/client";
import type {
  CreateCustomerInput,
  UpdateCustomerInput,
  CustomerQueryInput,
} from "./customer.validator";

export const customerService = {
  async createCustomer(
    input: CreateCustomerInput,
    organizationId: string,
    userId: string,
  ) {
    const customer = await prisma.customer.create({
      data: { ...input, organizationId },
    });

    await auditService.log({
      action: "CREATED",
      entity: "Customer",
      entityId: customer.id,
      organizationId,
      userId,
    });

    return customer;
  },

  async getCustomers(organizationId: string, query: CustomerQueryInput) {
    const { search, type, status, page, limit } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.CustomerWhereInput = {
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

    const [customers, total] = await prisma.$transaction([
      prisma.customer.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
        include: {
          _count: { select: { sales: true, deliveries: true } },
        },
      }),
      prisma.customer.count({ where }),
    ]);

    return {
      customers,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  },

  async getCustomer(customerId: string, organizationId: string) {
    const customer = await prisma.customer.findFirst({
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

    if (!customer) throw new Error("Customer not found");
    return customer;
  },

  async updateCustomer(
    customerId: string,
    input: UpdateCustomerInput,
    organizationId: string,
    userId: string,
  ) {
    const customer = await prisma.customer.update({
      where: { id: customerId, organizationId },
      data: input,
    });

    await auditService.log({
      action: "UPDATED",
      entity: "Customer",
      entityId: customer.id,
      organizationId,
      userId,
      metadata: input,
    });

    return customer;
  },

  async deleteCustomer(
    customerId: string,
    organizationId: string,
    userId: string,
  ) {
    await prisma.customer.update({
      where: { id: customerId, organizationId },
      data: { isActive: false },
    });

    await auditService.log({
      action: "DELETED",
      entity: "Customer",
      entityId: customerId,
      organizationId,
      userId,
    });
  },

  // ── Customer Analytics ────────────────────────────────────────────────────
  async getCustomerStats(organizationId: string) {
    const [total, walkIn, registered, topCustomers] = await Promise.all([
      prisma.customer.count({ where: { organizationId, isActive: true } }),
      prisma.customer.count({ where: { organizationId, type: "WALK_IN" } }),
      prisma.customer.count({ where: { organizationId, type: "REGISTERED" } }),
      prisma.customer.findMany({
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
