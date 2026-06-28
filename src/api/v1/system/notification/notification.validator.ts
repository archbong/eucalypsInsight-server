import { z } from "zod";
import {
  NotificationType as PrismaNotificationType,
  NotificationPriority as PrismaNotificationPriority,
} from "@prisma/client";

// Notification type and priority enums
// Using the Prisma-generated enums which now include the new values:
// LOW_STOCK, SALE_COMPLETED, PAYMENT_RECEIVED, STOCK_TRANSFER_SENT,
// DELIVERY_UPDATED, TEAM_INVITATION, PURCHASE_ORDER_RECEIVED,
// SYSTEM_ALERT, BILLING_FAILED, SUBSCRIPTION_RENEWED
export const notificationTypeEnum = z.nativeEnum(PrismaNotificationType);
export const notificationPriorityEnum = z.nativeEnum(
  PrismaNotificationPriority,
);

// Notification schemas
export const createNotificationSchema = z.object({
  type: notificationTypeEnum.default("SYSTEM_ALERT"),
  title: z
    .string()
    .min(1, "Title is required")
    .max(200, "Title must be less than 200 characters"),
  message: z
    .string()
    .min(1, "Message is required")
    .max(1000, "Message must be less than 1000 characters"),
  data: z.record(z.string(), z.any()).optional(),
  priority: notificationPriorityEnum.default("MEDIUM"),
  actionUrl: z.string().url().optional(),
  actionLabel: z.string().optional(),
  expiresAt: z.string().datetime().optional(),
  userIds: z.array(z.string()).optional(), // If not provided, sends to all organization members
});

export const markAsReadSchema = z
  .object({
    notificationIds: z.array(z.string()).optional(),
    markAll: z.boolean().default(false),
  })
  .refine(
    (data) =>
      data.markAll || (data.notificationIds && data.notificationIds.length > 0),
    {
      message:
        "Either markAll must be true or notificationIds must be provided",
    },
  );

export const archiveNotificationsSchema = z
  .object({
    notificationIds: z.array(z.string()).optional(),
    archiveAll: z.boolean().default(false),
  })
  .refine(
    (data) =>
      data.archiveAll ||
      (data.notificationIds && data.notificationIds.length > 0),
    {
      message:
        "Either archiveAll must be true or notificationIds must be provided",
    },
  );

export const notificationQuerySchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  unreadOnly: z.coerce.boolean().optional(),
  archived: z.coerce.boolean().optional(),
  type: notificationTypeEnum.optional(),
  priority: notificationPriorityEnum.optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
});

// Preferences schemas
export const notificationChannelSchema = z.object({
  enabled: z.boolean().default(true),
  types: z.array(notificationTypeEnum).default([]),
});

export const notificationPreferencesSchema = z.object({
  email: notificationChannelSchema.default({
    enabled: true,
    types: ["SYSTEM_ALERT", "BILLING_FAILED", "SUBSCRIPTION_RENEWED"],
  }),
  push: notificationChannelSchema.default({
    enabled: false,
    types: [],
  }),
  inApp: notificationChannelSchema.default({
    enabled: true,
    types: [
      "SYSTEM_ALERT",
      "LOW_STOCK",
      "SALE_COMPLETED",
      "PAYMENT_RECEIVED",
      "STOCK_TRANSFER_SENT",
      "DELIVERY_UPDATED",
      "TEAM_INVITATION",
      "PURCHASE_ORDER_RECEIVED",
      "BILLING_FAILED",
      "SUBSCRIPTION_RENEWED",
    ],
  }),
  digestFrequency: z
    .enum(["REALTIME", "HOURLY", "DAILY", "WEEKLY"])
    .default("DAILY"),
  quietHours: z
    .object({
      start: z
        .string()
        .regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Must be HH:MM format"),
      end: z
        .string()
        .regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Must be HH:MM format"),
      enabled: z.boolean().default(false),
    })
    .optional(),
});

export const updatePreferencesSchema = notificationPreferencesSchema.partial();

// Type exports
export type CreateNotificationInput = z.infer<typeof createNotificationSchema>;
export type MarkAsReadInput = z.infer<typeof markAsReadSchema>;
export type ArchiveNotificationsInput = z.infer<
  typeof archiveNotificationsSchema
>;
export type NotificationQueryInput = z.infer<typeof notificationQuerySchema>;
export type NotificationPreferencesInput = z.infer<
  typeof notificationPreferencesSchema
>;
