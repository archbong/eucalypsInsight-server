import { eventBus } from "../core/event.bus";
import { prisma } from "@lib/prisma";
import { InvoiceStatus } from "@prisma/client";
import logger from "@lib/logger";

export const registerInvoiceSubscribers = () => {
  eventBus.on("SALE.CREATED", async (event) => {
    const { id: eventId, organizationId, data } = event;
    const { saleId, invoiceNumber, paymentStatus } = data;

    try {
      await prisma.$transaction(async (tx) => {
        // 1. Idempotency Check
        const existing = await tx.processedEvent.findUnique({
          where: {
            eventId_subscriber: { eventId, subscriber: "invoice.subscriber" },
          },
        });

        if (existing) return;

        // 2. Process
        const dueDate = new Date();
        dueDate.setDate(dueDate.getDate() + 7); // 7 days due date by default

        await tx.saleInvoice.create({
          data: {
            number: invoiceNumber,
            saleId,
            organizationId,
            status:
              paymentStatus === "PAID"
                ? InvoiceStatus.PAID
                : InvoiceStatus.ISSUED,
            dueDate,
          },
        });

        // 3. Mark processed
        await tx.processedEvent.create({
          data: {
            eventId,
            organizationId,
            subscriber: "invoice.subscriber",
          },
        });
      });
    } catch (error) {
      logger.error(
        { err: error, eventId, subscriber: "invoice.subscriber" },
        `Error processing SALE.CREATED event ${eventId}`,
      );
    }
  });
};
