"use strict";
// payment-success.template.ts
Object.defineProperty(exports, "__esModule", { value: true });
exports.paymentSuccessTemplate = void 0;
exports.paymentSuccessTemplate = {
    channels: ["in_app", "email"],
    in_app: {
        title: "Payment Successful",
        body: (data) => `Your payment of ${data.currency} ${data.amount} was successful.`
    },
    email: {
        subject: "Payment Successful",
        html: (data) => `
      <h2>Payment Successful</h2>
      <p>Your payment of <strong>${data.currency} ${data.amount}</strong> was successful.</p>
    `
    }
};
