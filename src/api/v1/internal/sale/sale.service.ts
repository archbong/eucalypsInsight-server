import { prisma } from "@lib/prisma";
import { auditService } from "@v1/system/audit/audit.service";
import { eventBus } from "src/events/core/event.bus";
import logger from "@lib/logger";
import {
  InventoryMovementType,
  Prisma,
  SaleStatus,
  PaymentStatus,
  InvoiceStatus,
} from "@prisma/client";
import type {
  CreateSaleInput,
  UpdateSaleStatusInput,
  UpdatePaymentInput,
  SaleQueryInput,
} from "./sale.validator";

// ── Generate sequential invoice number ───────────────────────────────────────
var generateInvoiceNumber = async function (organizationId: string): Promise<string> {
  var count = await prisma.saleInvoice.count({ where: { organizationId: organizationId } });
  var ts = Date.now().toString().slice(-4);
  return "INV-" + String(count + 1).padStart(4, "0") + "-" + ts;
};

// ── Generate sale reference ───────────────────────────────────────────────────
const generateSaleReference = (): string => `SALE-${Date.now()}`;

export const saleService = {
  // ── Create Sale ───────────────────────────────────────────────────────────
  async createSale(
    input: CreateSaleInput,
    organizationId: string,
    userId: string | null,
  ) {
    // Auto-create or reuse walk-in customer for guest checkouts
    let customerId = input.customerId || null;
    if (!customerId && (input as any).guest) {
      var guest = (input as any).guest;
      var customer = await prisma.customer.findFirst({
        where: {
          organizationId: organizationId,
          phone: guest.phone || undefined,
          type: "WALK_IN",
        },
      });
      if (!customer) {
        customer = await prisma.customer.create({
          data: {
            firstName: guest.firstName,
            lastName: guest.lastName || "",
            email: null,
            phone: guest.phone || null,
            address: guest.address || null,
            type: "WALK_IN",
            status: "ACTIVE",
            organizationId: organizationId,
          },
        });
      }
      customerId = customer.id;
    }

    const warehouse = await prisma.warehouse.findUnique({
      where: { organizationId },
    });
    if (!warehouse)
      throw new Error("Warehouse not found. Please set up a warehouse first.");

    // Validate stock availability for all items
    for (const item of input.items) {
      const inventory = await prisma.inventory.findFirst({
        where: {
          warehouseId: warehouse.id,
          productId: item.productId,
          variantId: item.variantId ?? null,
        },
      });

      if (!inventory || inventory.quantity < item.quantity) {
        const product = await prisma.product.findUnique({
          where: { id: item.productId },
        });
        throw new Error(
          `Insufficient stock for product: ${product?.name ?? item.productId}`,
        );
      }
    }

    // Calculate totals
    const subTotal = input.items.reduce(
      (sum, item) => sum + item.quantity * item.unitPrice - item.discountAmount,
      0,
    );
    const discountAmount = input.discount ?? 0;
    const taxAmount = input.tax ?? 0;
    const totalAmount = subTotal - discountAmount + taxAmount;
    const amountPaid = input.amountPaid ?? 0;
    const balanceDue = totalAmount - amountPaid;

    const paymentStatus: PaymentStatus =
      amountPaid <= 0 ? "UNPAID" : balanceDue <= 0 ? "PAID" : "PARTIAL";

    const reference = generateSaleReference();
    const invoiceNumber = await generateInvoiceNumber(organizationId);

    // Create sale, items, inventory movements, invoice and delivery atomically
    const sale = await prisma.$transaction(async (tx) => {
      const newSale = await tx.sale.create({
        data: {
          reference,
          organizationId,
          warehouseId: warehouse.id,
          createdById: userId || undefined,
          customerId: customerId,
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
            })) as Prisma.SaleItemUncheckedCreateWithoutSaleInput[],
          },
        },
        include: {
          items: true,
        },
      });

      logger.info(
        {
          type: "sale_created_event",
          organizationId,
          saleId: newSale.id,
          eventType: "SALE.CREATED",
        },
        `Emitting SALE.CREATED event for organization ${organizationId}, sale ${newSale.id}`,
      );

      // Publish event for inventory deduction, invoice generation, and delivery creation
      await eventBus.emit({
        type: "SALE.CREATED",
        organizationId,
        data: {
          saleId: newSale.id,
          userId: userId ?? undefined,
          reference: newSale.reference,
          items: newSale.items,
          invoiceNumber,
          paymentStatus,
          customerId: customerId,
          delivery: input.delivery,
        },
      });

      return newSale;
    });

    await auditService.log({
      action: "CREATED",
      entity: "Sale",
      entityId: sale.id,
      organizationId,
      userId: userId ?? undefined,
      metadata: { reference, totalAmount, itemCount: input.items.length },
    });

    // Return full sale with invoice and delivery
    return prisma.sale.findUnique({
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
  async getSales(organizationId: string, query: SaleQueryInput) {
    const { status, paymentStatus, customerId, from, to, page, limit } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.SaleWhereInput = {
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

    const [sales, total] = await prisma.$transaction([
      prisma.sale.findMany({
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
      prisma.sale.count({ where }),
    ]);

    return {
      sales,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  },

  // ── Get Single Sale ───────────────────────────────────────────────────────
  async getSale(saleId: string, organizationId: string) {
    const sale = await prisma.sale.findFirst({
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

    if (!sale) throw new Error("Sale not found");
    return sale;
  },

  // ── Update Sale Status ────────────────────────────────────────────────────
  async updateSaleStatus(
    saleId: string,
    input: UpdateSaleStatusInput,
    organizationId: string,
    userId: string,
  ) {
    const sale = await prisma.sale.findFirst({
      where: { id: saleId, organizationId },
    });
    if (!sale) throw new Error("Sale not found");

    const updated = await prisma.sale.update({
      where: { id: saleId },
      data: { status: input.status },
    });

    await auditService.log({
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
  async updatePayment(
    saleId: string,
    input: UpdatePaymentInput,
    organizationId: string,
    userId: string,
  ) {
    const sale = await prisma.sale.findFirst({
      where: { id: saleId, organizationId },
    });
    if (!sale) throw new Error("Sale not found");

    const newAmountPaid = sale.amountPaid + input.amountPaid;
    const balanceDue = sale.totalAmount - newAmountPaid;

    const paymentStatus: PaymentStatus =
      newAmountPaid <= 0 ? "UNPAID" : balanceDue <= 0 ? "PAID" : "PARTIAL";

    const [updatedSale] = await prisma.$transaction([
      prisma.sale.update({
        where: { id: saleId },
        data: {
          amountPaid: newAmountPaid,
          balanceDue: Math.max(0, balanceDue),
          paymentStatus,
          paymentMethod: input.paymentMethod,
          status: paymentStatus === "PAID" ? SaleStatus.COMPLETED : sale.status,
        },
      }),
      // Update invoice status if fully paid
      ...(paymentStatus === "PAID"
        ? [
            prisma.saleInvoice.update({
              where: { saleId },
              data: { status: InvoiceStatus.PAID },
            }),
          ]
        : []),
    ]);

    await auditService.log({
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
  async cancelSale(saleId: string, organizationId: string, userId: string) {
    const sale = await prisma.sale.findFirst({
      where: { id: saleId, organizationId },
      include: { items: true },
    });

    if (!sale) throw new Error("Sale not found");
    if (sale.status === SaleStatus.CANCELLED)
      throw new Error("Sale is already cancelled");

    const warehouse = await prisma.warehouse.findUnique({
      where: { organizationId },
    });
    if (!warehouse) throw new Error("Warehouse not found");

    // Restore inventory and cancel sale atomically
    await prisma.$transaction(async (tx) => {
      for (const item of sale.items) {
        const inventory = await tx.inventory.update({
          where: {
            warehouseId_productId_variantId: {
              warehouseId: warehouse.id,
              productId: item.productId,
              variantId: item.variantId!,
            },
          },
          data: { quantity: { increment: item.quantity } },
        });

        await tx.inventoryMovement.create({
          data: {
            inventoryId: inventory.id,
            type: InventoryMovementType.RETURN,
            quantity: item.quantity,
            note: `Cancelled sale: ${sale.reference}`,
            reference: sale.reference,
            createdById: userId,
          },
        });
      }

      await tx.sale.update({
        where: { id: saleId },
        data: { status: SaleStatus.CANCELLED },
      });

      await tx.saleInvoice.update({
        where: { saleId },
        data: { status: InvoiceStatus.CANCELLED },
      });
    });

    await auditService.log({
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
  async getSalesStats(organizationId: string) {
    const today = new Date();
    const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);

    const [
      totalSales,
      totalRevenue,
      monthlySales,
      monthlyRevenue,
      salesByPaymentMethod,
      salesByStatus,
    ] = await Promise.all([
      prisma.sale.count({ where: { organizationId } }),

      prisma.sale.aggregate({
        where: { organizationId, status: { not: SaleStatus.CANCELLED } },
        _sum: { totalAmount: true },
      }),

      prisma.sale.count({
        where: { organizationId, createdAt: { gte: thisMonth } },
      }),

      prisma.sale.aggregate({
        where: {
          organizationId,
          createdAt: { gte: thisMonth },
          status: { not: SaleStatus.CANCELLED },
        },
        _sum: { totalAmount: true },
      }),

      prisma.sale.groupBy({
        by: ["paymentMethod"],
        where: { organizationId },
        _count: { id: true },
        _sum: { totalAmount: true },
      }),

      prisma.sale.groupBy({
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
