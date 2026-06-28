import admin from "firebase-admin";
import { NotificationProvider } from "../../core/provider.interface";
import { NotificationPayload } from "../../core/notification.types";

export class PushProvider implements NotificationProvider {
  async send(payload: NotificationPayload): Promise<void> {
    if (!payload.push) return;

    await admin.messaging().send({
      token: payload.push.token,
      notification: {
        title: payload.title,
        body: payload.message,
      },
      data: payload.push.data || {},
    });
  }
}