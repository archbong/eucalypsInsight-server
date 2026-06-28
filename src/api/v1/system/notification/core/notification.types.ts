export type Channel = "email" | "sms" | "push";

export interface NotificationPayload {
  organizationId: string;
  userId?: string;

  title: string;
  message: string;

  email?: {
    to: string;
    subject?: string;
    html?: string;
  };

  sms?: {
    to: string;
    message: string;
  };

  push?: {
    token: string;
    data?: Record<string, any>;
  };

  metadata?: Record<string, any>;
}