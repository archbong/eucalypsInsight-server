import { NotificationPayload } from "./notification.types";
import { providerRegistry } from "./provider.registry";

type Channel = "email" | "sms" | "push";

export class NotificationDispatcher {
  async dispatch(payload: NotificationPayload, channels: Channel[] = []) {
    if (channels.length === 0) return;

    const tasks = channels
      .filter((channel) => {
        const provider = providerRegistry[channel];
        if (!provider) {
          console.warn(`No provider registered for channel: ${channel}`);
          return false;
        }
        return true;
      })
      .map((channel) => providerRegistry[channel].send(payload));

    await Promise.allSettled(tasks);
  }
}
