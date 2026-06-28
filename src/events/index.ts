import "./subscribers/payment.subscriber";
import { registerAuditHandlers } from "./handlers/audit.handler";
import { registerNotificationHandlers } from "./handlers/notification.handler";
import { registerInventorySubscribers } from "./subscribers/inventory.subscriber";
import { registerInvoiceSubscribers } from "./subscribers/invoice.subscriber";
import { registerDeliverySubscribers } from "./subscribers/delivery.subscriber";
import { eventBus } from "./core/event.bus";
import logger from "@lib/logger";

export const initEventSystem = () => {
  registerAuditHandlers();
  registerNotificationHandlers();
  registerInventorySubscribers();
  registerInvoiceSubscribers();
  registerDeliverySubscribers();

  // Recover pending/failed events
  eventBus.recover().catch((err) => {
    logger.error({ err }, "Failed to recover events");
  });

  logger.info({ type: "event_system_initialized" }, "Event system initialized");
};
