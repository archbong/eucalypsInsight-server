// payment-success.template.ts

export const paymentSuccessTemplate = {
  channels: ["in_app", "email"],

  in_app: {
    title: "Payment Successful",
    body: (data: { amount: number; currency: string }) =>
      `Your payment of ${data.currency} ${data.amount} was successful.`
  },

  email: {
    subject: "Payment Successful",
    html: (data: { amount: number; currency: string }) => `
      <h2>Payment Successful</h2>
      <p>Your payment of <strong>${data.currency} ${data.amount}</strong> was successful.</p>
    `
  }
};