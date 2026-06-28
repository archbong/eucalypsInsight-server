"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.EmailProvider = void 0;
const resend_1 = require("resend");
const resend = new resend_1.Resend(process.env.RESEND_API_KEY);
class EmailProvider {
    async send(payload) {
        if (!payload.email)
            return;
        await resend.emails.send({
            from: "Your App <noreply@yourdomain.com>",
            to: payload.email.to,
            subject: payload.email.subject || payload.title,
            html: payload.email.html || `<p>${payload.message}</p>`,
        });
    }
}
exports.EmailProvider = EmailProvider;
