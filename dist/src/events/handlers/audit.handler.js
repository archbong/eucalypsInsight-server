"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.registerAuditHandlers = void 0;
const notification_dispatcher_1 = require("@v1/system/notification/core/notification.dispatcher");
const event_bus_1 = require("../core/event.bus");
const logger_1 = __importDefault(require("@lib/logger"));
const idempotency_1 = require("../utils/idempotency");
const dispatcher = new notification_dispatcher_1.NotificationDispatcher();
const registerAuditHandlers = () => {
    event_bus_1.eventBus.on("INVOICE.CREATED", async (event) => {
        const invoice = event.data;
        const { id: eventId, organizationId } = event;
        await (0, idempotency_1.processIfNotProcessed)({ eventId, organizationId, subscriber: "audit.invoice_created" }, async () => {
            logger_1.default.info({
                type: "audit_event",
                eventType: "INVOICE.CREATED",
                eventId,
                invoiceId: invoice.id,
                organizationId,
            }, "Invoice created audit");
            try {
                await dispatcher.dispatch({
                    organizationId,
                    title: "Invoice Created",
                    message: `Invoice ${invoice.id} created`,
                    email: {
                        to: invoice.customerEmail,
                    },
                }, ["email"]);
            }
            catch (error) {
                logger_1.default.error({
                    type: "audit_event_failed",
                    eventId,
                    subscriber: "audit.handler",
                    eventType: "INVOICE.CREATED",
                    err: error,
                }, "Failed to dispatch notification for invoice creation");
            }
        });
    });
    event_bus_1.eventBus.on("INVOICE.PAID", async (event) => {
        logger_1.default.info({
            type: "audit_event",
            eventType: "INVOICE.PAID",
            eventId: event.id,
            data: event.data,
            organizationId: event.organizationId,
        }, "Payment received audit");
    });
};
exports.registerAuditHandlers = registerAuditHandlers;
