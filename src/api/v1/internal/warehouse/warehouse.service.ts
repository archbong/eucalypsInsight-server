import { prisma } from "@lib/prisma";
import { auditService } from "@v1/system/audit/audit.service";
import type {
  CreateWarehouseInput,
  UpdateWarehouseInput,
} from "./warehouse.validator";

export const warehouseService = {
  async createWarehouse(
    input: CreateWarehouseInput,
    organizationId: string,
    userId: string,
  ) {
    const existing = await prisma.warehouse.findUnique({
      where: { organizationId },
    });
    if (existing) throw new Error("This organization already has a warehouse");

    const warehouse = await prisma.warehouse.create({
      data: { ...input, organizationId },
    });

    await auditService.log({
      action: "CREATED",
      entity: "Warehouse",
      entityId: warehouse.id,
      organizationId,
      userId,
    });

    return warehouse;
  },

  async getWarehouse(organizationId: string) {
    const warehouse = await prisma.warehouse.findUnique({
      where: { organizationId },
      include: {
        inventory: {
          include: { product: true, variant: true },
        },
        purchaseOrders: {
          orderBy: { createdAt: "desc" },
          take: 5,
        },
      },
    });

    if (!warehouse) throw new Error("Warehouse not found");
    return warehouse;
  },

  async updateWarehouse(
    organizationId: string,
    input: UpdateWarehouseInput,
    userId: string,
  ) {
    const warehouse = await prisma.warehouse.findUnique({
      where: { organizationId },
    });
    if (!warehouse) throw new Error("Warehouse not found");

    const updated = await prisma.warehouse.update({
      where: { organizationId },
      data: input,
    });

    await auditService.log({
      action: "UPDATED",
      entity: "Warehouse",
      entityId: warehouse.id,
      organizationId,
      userId,
      metadata: input,
    });

    return updated;
  },

  async deleteWarehouse(warehouseId: string, organizationId: string) {
    const warehouse = await prisma.warehouse.findUnique({
      where: { id: warehouseId, organizationId },
    });
    if (!warehouse) throw new Error("Warehouse not found");
    await prisma.warehouse.delete({ where: { id: warehouseId } });
  },

  // ── Warehouse Analytics ───────────────────────────────────────────────────
  async getWarehouseStats(organizationId: string) {
    const warehouse = await prisma.warehouse.findUnique({
      where: { organizationId },
    });
    if (!warehouse) throw new Error("Warehouse not found");

    const [totalProducts, totalInventoryValue, lowStockItems, recentMovements] =
      await Promise.all([
        prisma.inventory.count({ where: { warehouseId: warehouse.id } }),

        prisma.inventory
          .findMany({
            where: { warehouseId: warehouse.id },
            include: { product: true, variant: true },
          })
          .then((items) =>
            items.reduce((sum, item) => {
              const price = item.variant?.costPrice ?? item.product.costPrice;
              return sum + item.quantity * price;
            }, 0),
          ),

        prisma.inventory
          .findMany({
            where: {
              warehouseId: warehouse.id,
              quantity: { lte: prisma.inventory.fields.lowStockAlert },
            },
            include: { product: true, variant: true },
          })
          .catch(() => []), // fallback — raw query below handles this

        prisma.inventoryMovement.findMany({
          where: { inventory: { warehouseId: warehouse.id } },
          orderBy: { createdAt: "desc" },
          take: 10,
          include: {
            inventory: { include: { product: true } },
            createdBy: true,
          },
        }),
      ]);

    // Low stock — using raw for field comparison
    const lowStock = await prisma.$queryRaw<any[]>`
            SELECT i.*, p.name as product_name
            FROM inventories i
            JOIN products p ON p.id = i."productId"
            WHERE i."warehouseId" = ${warehouse.id}
            AND i.quantity <= i."lowStockAlert"
        `;

    return {
      totalProducts,
      totalInventoryValue,
      lowStockCount: lowStock.length,
      lowStockItems: lowStock,
      recentMovements,
    };
  },
};
