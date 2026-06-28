"use strict";
// src/modules/notifications/providers/email.provider.ts
Object.defineProperty(exports, "__esModule", { value: true });
exports.emailProvider = void 0;
const resend_1 = require("resend");
const resend = new resend_1.Resend(process.env.RESEND_API_KEY);
exports.emailProvider = {
    async send(params) {
        return resend.emails.send({
            from: process.env.EMAIL_FROM,
            to: params.to,
            subject: params.subject,
            html: params.html
        });
    }
};
