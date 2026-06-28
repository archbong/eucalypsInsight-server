// src/events/events/payment-success.event.ts
export const PAYMENT_SUCCESS = "PAYMENT.SUCCESS" as const;

export interface PaymentSuccessPayload {
  userId: string;
  amount: number;
  currency: string;
}
