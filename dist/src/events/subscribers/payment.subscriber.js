"use strict";
// src/events/subscribers/payment.subscriber.ts
Object.defineProperty(exports, "__esModule", { value: true });
const notification_service_1 = require("@v1/system/notification/core/notification.service");
const event_bus_1 = require("../core/event.bus");
const payment_success_event_1 = require("../events/payment-success.event");
const payment_success_template_1 = require("../../modules/notifications/templates/payment-success.template");
const idempotency_1 = require("../utils/idempotency");
event_bus_1.eventBus.on(payment_success_event_1.PAYMENT_SUCCESS, async (event) => {
    const { id: eventId, organizationId, data } = event;
    await (0, idempotency_1.processIfNotProcessed)({
        eventId,
        organizationId,
        subscriber: "payment.subscriber",
    }, async () => {
        await notification_service_1.notificationService.createFromTemplate({
            organizationId,
            userId: data.userId,
            template: payment_success_template_1.paymentSuccessTemplate,
            data: data,
            event: payment_success_event_1.PAYMENT_SUCCESS,
        });
    });
});
