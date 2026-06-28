import { eventBus } from "../core/event.bus";
import { prisma } from "@lib/prisma";
import { InventoryMovementType } from "@prisma/client";
import logger from "@lib/logger";

export const registerInventorySubscribers = () => {
  eventBus.on("SALE.CREATED", async (event) => {
    const { id: eventId, organizationId, data } = event;
    const { saleId, items, userId, reference } = data;

    try {
      await prisma.$transaction(async (tx) => {
        // 1. Idempotency Check
        const existing = await tx.processedEvent.findUnique({
          where: {
            eventId_subscriber: { eventId, subscriber: "inventory.subscriber" },
          },
        });

        if (existing) return;

        // 2. Process
        const sale = await tx.sale.findUnique({
          where: { id: saleId },
          select: { warehouseId: true },
        });

        if (!sale) throw new Error("Sale not found for inventory deduction");

        for (const item of items) {
          const inventory = await tx.inventory.update({
            where: {
              warehouseId_productId_variantId: {
                warehouseId: sale.warehouseId,
                productId: item.productId,
                variantId: item.variantId || "", // Assuming variantId can be empty string for unique constraint
              },
            },
            data: { quantity: { decrement: item.quantity } },
          });

          await tx.inventoryMovement.create({
            data: {
              inventoryId: inventory.id,
              type: InventoryMovementType.STOCK_OUT,
              quantity: item.quantity,
              costPrice: item.unitPrice,
              reference: reference || saleId,
              note: `Sale: ${reference || saleId}`,
              createdById: userId,
            },
          });
        }

        // 3. Mark processed
        await tx.processedEvent.create({
          data: {
            eventId,
            organizationId,
            subscriber: "inventory.subscriber",
          },
        });
      });
    } catch (error) {
      logger.error(
        { err: error, eventId, subscriber: "inventory.subscriber" },
        `Error processing SALE.CREATED event ${eventId}`,
      );
    }
  });
};
