import { NotificationPayload } from "./notification.types";

export interface NotificationProvider {
  send(payload: NotificationPayload): Promise<void>;
}