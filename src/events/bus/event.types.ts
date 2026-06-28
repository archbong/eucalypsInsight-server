export type EventType =
  | "USER.CREATED"
  | "USER.LOGIN"
  | "ORG.CREATED"
  | "INVOICE.CREATED"
  | "INVOICE.PAID"
  | "INVENTORY.UPDATED"
  | "ANALYTICS.EXPORTED"
  | "NOTIFICATION.SEND"
  | "PAYMENT.SUCCESS"
  | "SALE.CREATED";

export interface BaseEvent<T = any> {
  id: string;
  type: EventType;
  organizationId: string;
  timestamp: number;
  data: T;
}

export interface DomainEvent<T = any> {
  name: string;
  organizationId: string;
  payload: T;
  metadata?: Record<string, any>;
}