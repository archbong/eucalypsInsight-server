import { eventBus } from "../core/event.bus";
import { prisma } from "@lib/prisma";
import logger from "@lib/logger";

export const registerDeliverySubscribers = () => {
  eventBus.on("SALE.CREATED", async (event) => {
    const { id: eventId, organizationId, data } = event;
    const { saleId, customerId, delivery } = data;

    if (!delivery) return; // No delivery provided

    try {
      await prisma.$transaction(async (tx) => {
        // 1. Idempotency Check
        const existing = await tx.processedEvent.findUnique({
          where: {
            eventId_subscriber: { eventId, subscriber: "delivery.subscriber" },
          },
        });

        if (existing) return;

        // 2. Process
        await tx.delivery.create({
          data: {
            saleId,
            customerId,
            deliveryAddress: delivery.deliveryAddress,
            city: delivery.city,
            state: delivery.state,
            deliveryFee: delivery.deliveryFee,
            estimatedAt: delivery.estimatedAt,
            notes: delivery.notes,
            assignedToId: delivery.assignedToId,
          },
        });

        // 3. Mark processed
        await tx.processedEvent.create({
          data: {
            eventId,
            organizationId,
            subscriber: "delivery.subscriber",
          },
        });
      });
    } catch (error) {
      logger.error(
        { err: error, eventId, subscriber: "delivery.subscriber" },
        `Error processing SALE.CREATED event ${eventId}`,
      );
    }
  });
};
