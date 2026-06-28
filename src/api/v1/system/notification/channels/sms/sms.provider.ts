import { NotificationProvider } from "../../core/provider.interface";
import { NotificationPayload } from "../../core/notification.types";

export class SMSProvider implements NotificationProvider {
  async send(payload: NotificationPayload): Promise<void> {
    if (!payload.sms) return;

    const response = await fetch("https://api.ng.termii.com/api/sms/send", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        to: payload.sms.to,
        from: "YourApp",
        sms: payload.sms.message,
        type: "plain",
        channel: "generic",
        api_key: process.env.TERMII_API_KEY,
      }),
    });

    // Fetch does not throw on 4xx/5xx errors, so manual check is required
    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(
        `SMS send failed: ${response.status} ${JSON.stringify(errorData)}`,
      );
    }

    await response.json();
  }
}
