"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initEventSystem = void 0;
require("./subscribers/payment.subscriber");
const audit_handler_1 = require("./handlers/audit.handler");
const notification_handler_1 = require("./handlers/notification.handler");
const inventory_subscriber_1 = require("./subscribers/inventory.subscriber");
const invoice_subscriber_1 = require("./subscribers/invoice.subscriber");
const delivery_subscriber_1 = require("./subscribers/delivery.subscriber");
const event_bus_1 = require("./core/event.bus");
const logger_1 = __importDefault(require("@lib/logger"));
const initEventSystem = () => {
    (0, audit_handler_1.registerAuditHandlers)();
    (0, notification_handler_1.registerNotificationHandlers)();
    (0, inventory_subscriber_1.registerInventorySubscribers)();
    (0, invoice_subscriber_1.registerInvoiceSubscribers)();
    (0, delivery_subscriber_1.registerDeliverySubscribers)();
    // Recover pending/failed events
    event_bus_1.eventBus.recover().catch((err) => {
        logger_1.default.error({ err }, "Failed to recover events");
    });
    logger_1.default.info({ type: "event_system_initialized" }, "Event system initialized");
};
exports.initEventSystem = initEventSystem;
