export enum NotificationType {
  LOW_STOCK = "LOW_STOCK",
  SALE_COMPLETED = "SALE_COMPLETED",
  PAYMENT_RECEIVED = "PAYMENT_RECEIVED",
  STOCK_TRANSFER_SENT = "STOCK_TRANSFER_SENT",
  DELIVERY_UPDATED = "DELIVERY_UPDATED",
  TEAM_INVITATION = "TEAM_INVITATION",
  PURCHASE_ORDER_RECEIVED = "PURCHASE_ORDER_RECEIVED",
  SYSTEM_ALERT = "SYSTEM_ALERT",
  BILLING_FAILED = "BILLING_FAILED",
  SUBSCRIPTION_RENEWED = "SUBSCRIPTION_RENEWED",
}

export enum NotificationPriority {
  LOW = "LOW",
  MEDIUM = "MEDIUM",
  HIGH = "HIGH",
  URGENT = "URGENT",
}

export interface NotificationDTO {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  data?: Record<string, unknown>;
  isRead: boolean;
  isArchived: boolean;
  priority: NotificationPriority;
  actionUrl?: string;
  actionLabel?: string;
  expiresAt?: string;
  createdAt: string;
  readAt?: string;
  archivedAt?: string;
}

export interface NotificationPreferencesDTO {
  email: { enabled: boolean; types: NotificationType[] };
  push: { enabled: boolean; types: NotificationType[] };
  inApp: { enabled: boolean; types: NotificationType[] };
  digestFrequency: "REALTIME" | "HOURLY" | "DAILY" | "WEEKLY";
}
