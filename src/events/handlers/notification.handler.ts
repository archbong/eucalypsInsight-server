import { eventBus } from "../core/event.bus";
import logger from "@lib/logger";
import { processIfNotProcessed } from "../utils/idempotency";

export const registerNotificationHandlers = () => {
  eventBus.on("NOTIFICATION.SEND", async (event) => {
    const payload = event.data;
    const { id: eventId, organizationId } = event;

    await processIfNotProcessed(
      { eventId, organizationId, subscriber: "notification.handler" },
      async () => {
        logger.info(
          {
            type: "notification_event",
            eventId,
            organizationId,
            payload,
          },
          "Dispatch notification",
        );
      },
    );
  });
};
