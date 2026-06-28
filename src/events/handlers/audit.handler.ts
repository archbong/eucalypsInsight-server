import { NotificationDispatcher } from "@v1/system/notification/core/notification.dispatcher";
import { eventBus } from "../core/event.bus";
import logger from "@lib/logger";
import { processIfNotProcessed } from "../utils/idempotency";

const dispatcher = new NotificationDispatcher();

export const registerAuditHandlers = () => {
  eventBus.on("INVOICE.CREATED", async (event) => {
    const invoice = event.data;
    const { id: eventId, organizationId } = event;

    await processIfNotProcessed(
      { eventId, organizationId, subscriber: "audit.invoice_created" },
      async () => {
        logger.info(
          {
            type: "audit_event",
            eventType: "INVOICE.CREATED",
            eventId,
            invoiceId: invoice.id,
            organizationId,
          },
          "Invoice created audit",
        );

        try {
          await dispatcher.dispatch(
            {
              organizationId,
              title: "Invoice Created",
              message: `Invoice ${invoice.id} created`,
              email: {
                to: invoice.customerEmail,
              },
            },
            ["email"],
          );
        } catch (error: any) {
          logger.error(
            {
              type: "audit_event_failed",
              eventId,
              subscriber: "audit.handler",
              eventType: "INVOICE.CREATED",
              err: error,
            },
            "Failed to dispatch notification for invoice creation",
          );
        }
      },
    );
  });

  eventBus.on("INVOICE.PAID", async (event) => {
    logger.info(
      {
        type: "audit_event",
        eventType: "INVOICE.PAID",
        eventId: event.id,
        data: event.data,
        organizationId: event.organizationId,
      },
      "Payment received audit",
    );
  });
};
