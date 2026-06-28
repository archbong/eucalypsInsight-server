import { NotificationProvider } from "../../core/provider.interface";
import { NotificationPayload } from "../../core/notification.types";
import { Resend } from "resend";

const resend = new Resend(process.env.RESEND_API_KEY);

export class EmailProvider implements NotificationProvider {
  async send(payload: NotificationPayload): Promise<void> {
    if (!payload.email) return;

    await resend.emails.send({
      from: "Your App <noreply@yourdomain.com>",
      to: payload.email.to,
      subject: payload.email.subject || payload.title,
      html: payload.email.html || `<p>${payload.message}</p>`,
    });
  }
}