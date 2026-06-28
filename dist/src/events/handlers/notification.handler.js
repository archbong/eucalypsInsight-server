"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerNotificationHandlers = void 0;
const event_bus_1 = require("../core/event.bus");
const logger_1 = __importDefault(require("@lib/logger"));
const idempotency_1 = require("../utils/idempotency");
const registerNotificationHandlers = () => {
    event_bus_1.eventBus.on("NOTIFICATION.SEND", async (event) => {
        const payload = event.data;
        const { id: eventId, organizationId } = event;
        await (0, idempotency_1.processIfNotProcessed)({ eventId, organizationId, subscriber: "notification.handler" }, async () => {
            logger_1.default.info({
                type: "notification_event",
                eventId,
                organizationId,
                payload,
            }, "Dispatch notification");
        });
    });
};
exports.registerNotificationHandlers = registerNotificationHandlers;
