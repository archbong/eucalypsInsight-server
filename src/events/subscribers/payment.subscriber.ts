// src/events/subscribers/payment.subscriber.ts

import { notificationService } from "@v1/system/notification/core/notification.service";
import { eventBus } from "../core/event.bus";
import {
  PAYMENT_SUCCESS,
  PaymentSuccessPayload,
} from "../events/payment-success.event";
import { paymentSuccessTemplate } from "../../modules/notifications/templates/payment-success.template";
import { processIfNotProcessed } from "../utils/idempotency";

eventBus.on<PaymentSuccessPayload>(PAYMENT_SUCCESS, async (event) => {
  const { id: eventId, organizationId, data } = event;

  await processIfNotProcessed(
    {
      eventId,
      organizationId,
      subscriber: "payment.subscriber",
    },
    async () => {
      await notificationService.createFromTemplate({
        organizationId,
        userId: data.userId,
        template: paymentSuccessTemplate,
        data: data,
        event: PAYMENT_SUCCESS,
      });
    },
  );
});
