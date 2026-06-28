import { prisma } from "@lib/prisma";
import { auditService } from "@v1/system/audit/audit.service";
import { AppError } from "@shared/errors/app.error";
import logger from "@lib/logger";
import {
  InventoryMovementType,
  PurchaseOrderStatus,
  StockTransferStatus,
} from "@prisma/client";
import { v4 as uuidv4 } from "uuid";
import type {
  StockMovementInput,
  StockTransferInput,
  CreatePurchaseOrderInput,
  ReceivePurchaseOrderInput,
  InventoryQueryInput,
} from "./inventory.validator";

// ── Helper to build the compound unique key cleanly ──────────────────────────
export const inventoryService = {
  // ── Get Inventory
  async getInventory(organizationId: string, query: InventoryQueryInput) {
    const warehouse = await prisma.warehouse.findUnique({
      where: { organizationId },
    });
    if (!warehouse) throw new Error("Warehouse not found");

    const { productId, lowStock, page, limit } = query;
    const skip = (page - 1) * limit;

    const where: any = {
      warehouseId: warehouse.id,
      ...(productId && { productId }),
    };

    const [items, total] = await prisma.$transaction([
      prisma.inventory.findMany({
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
      prisma.inventory.count({ where }),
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
  async recordMovement(
    input: StockMovementInput,
    organizationId: string,
    userId: string,
  ) {
    const warehouse = await prisma.warehouse.findUnique({
      where: { organizationId },
    });
    if (!warehouse) throw new Error("Warehouse not found");

    // Manual upsert — compound unique with nullable variantId can't be used directly
    let inventory = await prisma.inventory.findFirst({
      where: {
        warehouseId: warehouse.id,
        productId: input.productId,
        variantId: input.variantId || null,
      },
      orderBy: { quantity: "desc" },
    });

    if (!inventory) {
      inventory = await prisma.inventory.create({
        data: {
          warehouseId: warehouse.id,
          productId: input.productId,
          variantId: input.variantId || null,
          quantity: 0,
          lowStockAlert: (input as any).lowStockAlert ?? 10,
        },
      });
    } else if ((input as any).lowStockAlert !== undefined) {
      inventory = await prisma.inventory.update({
        where: { id: inventory.id },
        data: { lowStockAlert: (input as any).lowStockAlert },
      });
    }

    // Calculate new quantity
    const isDeduction =
      input.type === InventoryMovementType.STOCK_OUT ||
      input.type === InventoryMovementType.TRANSFER;

    const newQty = isDeduction
      ? inventory.quantity - input.quantity
      : inventory.quantity + input.quantity;

    if (newQty < 0)
      throw new AppError(
        "Insufficient stock — add stock first before removing",
        400,
      );

    // Update inventory and create movement in a transaction
    const [updatedInventory, movement] = await prisma.$transaction([
      prisma.inventory.update({
        where: { id: inventory.id },
        data: { quantity: newQty },
      }),
      prisma.inventoryMovement.create({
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

    await auditService.log({
      action: "UPDATED",
      entity: "Inventory",
      entityId: inventory.id,
      organizationId,
      userId,
      metadata: { type: input.type, quantity: input.quantity, newQty },
    });

    // Trigger low stock notification if stock dropped to/below alert threshold
    if (newQty <= updatedInventory.lowStockAlert && newQty > 0) {
      const product = await prisma.product.findUnique({
        where: { id: input.productId },
        select: { name: true },
      });
      if (product) {
        try {
          const { notificationService } =
            await import("@v1/system/notification/core/notification.service");
          await notificationService.createNotification(
            {
              type: "LOW_STOCK",
              title: `Low Stock Alert: ${product.name}`,
              message: `${product.name} has ${newQty} units remaining (threshold: ${updatedInventory.lowStockAlert}). ${updatedInventory.variantId ? "Variant-specific stock is low." : "Main product stock is low."}`,
              data: {
                productId: input.productId,
                currentStock: newQty,
                threshold: updatedInventory.lowStockAlert,
              },
              priority: "HIGH",
            },
            organizationId,
            userId,
          );
        } catch (notifErr: any) {
          logger.warn(
            { err: notifErr },
            "Failed to send low stock notification",
          );
        }
      }
    }

    return { inventory: updatedInventory, movement };
  },

  // ── Stock Transfer
  async createStockTransfer(
    input: StockTransferInput,
    organizationId: string,
    userId: string,
  ) {
    const fromWarehouse = await prisma.warehouse.findUnique({
      where: { organizationId },
    });
    if (!fromWarehouse) throw new Error("Source warehouse not found");

    const toWarehouse = await prisma.warehouse.findUnique({
      where: { id: input.toWarehouseId },
    });
    if (!toWarehouse) throw new Error("Destination warehouse not found");

    // Validate stock availability
    for (const item of input.items) {
      const inv = await prisma.inventory.findUnique({
        where: {
          warehouseId_productId_variantId: {
            warehouseId: fromWarehouse.id,
            productId: item.productId,
            variantId: item.variantId!,
          },
        },
      });
      if (!inv || inv.quantity < item.quantity) {
        throw new Error(`Insufficient stock for product ${item.productId}`);
      }
    }

    const transfer = await prisma.stockTransfer.create({
      data: {
        fromWarehouseId: fromWarehouse.id,
        toWarehouseId: input.toWarehouseId,
        reference:
          input.reference || `ST-${uuidv4().slice(0, 8).toUpperCase()}`,
        note: input.note,
        createdById: userId,
        status: StockTransferStatus.PENDING,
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

    await auditService.log({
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
  async completeStockTransfer(
    transferId: string,
    organizationId: string,
    userId: string,
  ) {
    // Load transfer with fromWarehouse to verify organization ownership
    const transfer = await prisma.stockTransfer.findUnique({
      where: { id: transferId },
      include: { items: true, fromWarehouse: true },
    });

    if (!transfer) throw new Error("Transfer not found");
    if (transfer.status !== StockTransferStatus.PENDING)
      throw new Error("Transfer is not pending");

    // Verify this transfer belongs to the requesting organization
    if (transfer.fromWarehouse.organizationId !== organizationId) {
      throw new Error("Transfer does not belong to this organization");
    }

    // Deduct from source & add to destination atomically
    await prisma.$transaction(async (tx) => {
      for (const item of transfer.items) {
        // Deduct from source
        await tx.inventory.update({
          where: {
            warehouseId_productId_variantId: {
              warehouseId: transfer.fromWarehouseId,
              productId: item.productId,
              variantId: item.variantId!,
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
              variantId: item.variantId!,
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
        data: { status: StockTransferStatus.SENT },
      });
    });

    await auditService.log({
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
  async createPurchaseOrder(
    input: CreatePurchaseOrderInput,
    organizationId: string,
    userId: string,
  ) {
    const warehouse = await prisma.warehouse.findUnique({
      where: { organizationId },
    });
    if (!warehouse) throw new Error("Warehouse not found");

    const totalAmount = input.items.reduce(
      (sum, i) => sum + i.quantity * i.costPrice,
      0,
    );
    const reference = `PO-${Date.now()}`;

    const po = await prisma.purchaseOrder.create({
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

    await auditService.log({
      action: "CREATED",
      entity: "PurchaseOrder",
      entityId: po.id,
      organizationId,
      userId,
      metadata: { reference, totalAmount },
    });

    return po;
  },

  async receivePurchaseOrder(
    poId: string,
    input: ReceivePurchaseOrderInput,
    organizationId: string,
    userId: string,
  ) {
    const po = await prisma.purchaseOrder.findFirst({
      where: { id: poId, organizationId },
      include: { items: true, warehouse: true },
    });

    if (!po) throw new Error("Purchase order not found");
    if (po.status === PurchaseOrderStatus.CANCELLED)
      throw new Error("Purchase order is cancelled");
    if (po.status === PurchaseOrderStatus.RECEIVED)
      throw new Error("Purchase order already fully received");

    await prisma.$transaction(async (tx) => {
      for (const received of input.items) {
        const poItem = po.items.find(
          (i) => i.id === received.purchaseOrderItemId,
        );
        if (!poItem) continue;

        // Update received qty on PO item
        await tx.purchaseOrderItem.update({
          where: { id: poItem.id },
          data: { receivedQty: { increment: received.receivedQty } },
        });

        // Add to inventory (manual upsert — compound unique with nullable variantId)
        let inv = await tx.inventory.findFirst({
          where: {
            warehouseId: po.warehouseId,
            productId: poItem.productId,
            variantId: poItem.variantId || null,
          },
        });

        if (!inv) {
          inv = await tx.inventory.create({
            data: {
              warehouseId: po.warehouseId,
              productId: poItem.productId,
              variantId: poItem.variantId || null,
              quantity: received.receivedQty,
            },
          });
        } else {
          inv = await tx.inventory.update({
            where: { id: inv.id },
            data: { quantity: { increment: received.receivedQty } },
          });
        }

        // Record movement
        await tx.inventoryMovement.create({
          data: {
            inventoryId: inv.id,
            type: InventoryMovementType.PURCHASE_ORDER,
            quantity: received.receivedQty,
            costPrice: poItem.costPrice,
            reference: po.reference,
            createdById: userId,
          },
        });
      }

      // Check if fully received
      const updatedItems = await tx.purchaseOrderItem.findMany({
        where: { purchaseOrderId: poId },
      });
      const isFullyReceived = updatedItems.every(
        (i) => i.receivedQty >= i.quantity,
      );
      const isPartial = updatedItems.some((i) => i.receivedQty > 0);

      await tx.purchaseOrder.update({
        where: { id: poId },
        data: {
          status: isFullyReceived
            ? PurchaseOrderStatus.RECEIVED
            : isPartial
              ? PurchaseOrderStatus.PARTIAL
              : po.status,
        },
      });
    });

    await auditService.log({
      action: "UPDATED",
      entity: "PurchaseOrder",
      entityId: po.id,
      organizationId,
      userId,
      metadata: { action: "receive_items" },
    });

    return { message: "Stock received successfully" };
  },

  async getPurchaseOrder(poId: string, organizationId: string) {
    const po = await prisma.purchaseOrder.findFirst({
      where: { id: poId, organizationId },
      include: {
        supplier: true,
        warehouse: true,
        items: { include: { product: true, variant: true } },
      },
    });
    if (!po) throw new Error("Purchase order not found");
    return po;
  },

  async updatePurchaseOrder(
    poId: string,
    organizationId: string,
    data: { status?: PurchaseOrderStatus; notes?: string },
  ) {
    const po = await prisma.purchaseOrder.findFirst({
      where: { id: poId, organizationId },
    });
    if (!po) throw new Error("Purchase order not found");
    return prisma.purchaseOrder.update({
      where: { id: poId },
      data,
      include: {
        supplier: true,
        warehouse: true,
        items: { include: { product: true, variant: true } },
      },
    });
  },

  async cancelPurchaseOrder(
    poId: string,
    organizationId: string,
    reason?: string,
  ) {
    const po = await prisma.purchaseOrder.findFirst({
      where: { id: poId, organizationId },
    });
    if (!po) throw new Error("Purchase order not found");
    return prisma.purchaseOrder.update({
      where: { id: poId },
      data: { status: "CANCELLED", notes: reason || po.notes },
      include: {
        supplier: true,
        warehouse: true,
        items: { include: { product: true, variant: true } },
      },
    });
  },

  async getPurchaseOrders(organizationId: string, page = 1, limit = 10) {
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      prisma.purchaseOrder.findMany({
        where: { organizationId },
        include: {
          supplier: true,
          warehouse: true,
          items: { include: { product: true, variant: true } },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.purchaseOrder.count({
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
  async getInventoryValuation(organizationId: string) {
    const warehouse = await prisma.warehouse.findUnique({
      where: { organizationId },
    });
    if (!warehouse) throw new Error("Warehouse not found");

    const inventories = await prisma.inventory.findMany({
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
        const stockIns = inv.movements.filter(
          (m) => m.type === "STOCK_IN" || m.type === "PURCHASE_ORDER",
        );
        const totalCost = stockIns.reduce(
          (s, m) => s + (m.costPrice ?? 0) * m.quantity,
          0,
        );
        const totalQty = stockIns.reduce((s, m) => s + m.quantity, 0);
        const avgCost = totalQty > 0 ? totalCost / totalQty : 0;
        value = avgCost * inv.quantity;
      } else {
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
