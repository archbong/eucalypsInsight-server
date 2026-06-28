// src/modules/notifications/queue/types.ts

export type SendEmailJob = {
  type: "SEND_EMAIL";
  to: string;
  subject: string;
  html: string;
};