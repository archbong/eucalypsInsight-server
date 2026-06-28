"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updatePreferencesSchema = exports.notificationPreferencesSchema = exports.notificationChannelSchema = exports.notificationQuerySchema = exports.archiveNotificationsSchema = exports.markAsReadSchema = exports.createNotificationSchema = exports.notificationPriorityEnum = exports.notificationTypeEnum = void 0;
const zod_1 = require("zod");
const client_1 = require("@prisma/client");
// Notification type and priority enums
// Using the Prisma-generated enums which now include the new values:
// LOW_STOCK, SALE_COMPLETED, PAYMENT_RECEIVED, STOCK_TRANSFER_SENT,
// DELIVERY_UPDATED, TEAM_INVITATION, PURCHASE_ORDER_RECEIVED,
// SYSTEM_ALERT, BILLING_FAILED, SUBSCRIPTION_RENEWED
exports.notificationTypeEnum = zod_1.z.nativeEnum(client_1.NotificationType);
exports.notificationPriorityEnum = zod_1.z.nativeEnum(client_1.NotificationPriority);
// Notification schemas
exports.createNotificationSchema = zod_1.z.object({
    type: exports.notificationTypeEnum.default("SYSTEM_ALERT"),
    title: zod_1.z
        .string()
        .min(1, "Title is required")
        .max(200, "Title must be less than 200 characters"),
    message: zod_1.z
        .string()
        .min(1, "Message is required")
        .max(1000, "Message must be less than 1000 characters"),
    data: zod_1.z.record(zod_1.z.string(), zod_1.z.any()).optional(),
    priority: exports.notificationPriorityEnum.default("MEDIUM"),
    actionUrl: zod_1.z.string().url().optional(),
    actionLabel: zod_1.z.string().optional(),
    expiresAt: zod_1.z.string().datetime().optional(),
    userIds: zod_1.z.array(zod_1.z.string()).optional(), // If not provided, sends to all organization members
});
exports.markAsReadSchema = zod_1.z
    .object({
    notificationIds: zod_1.z.array(zod_1.z.string()).optional(),
    markAll: zod_1.z.boolean().default(false),
})
    .refine((data) => data.markAll || (data.notificationIds && data.notificationIds.length > 0), {
    message: "Either markAll must be true or notificationIds must be provided",
});
exports.archiveNotificationsSchema = zod_1.z
    .object({
    notificationIds: zod_1.z.array(zod_1.z.string()).optional(),
    archiveAll: zod_1.z.boolean().default(false),
})
    .refine((data) => data.archiveAll ||
    (data.notificationIds && data.notificationIds.length > 0), {
    message: "Either archiveAll must be true or notificationIds must be provided",
});
exports.notificationQuerySchema = zod_1.z.object({
    page: zod_1.z.coerce.number().int().positive().default(1),
    limit: zod_1.z.coerce.number().int().min(1).max(100).default(50),
    unreadOnly: zod_1.z.coerce.boolean().optional(),
    archived: zod_1.z.coerce.boolean().optional(),
    type: exports.notificationTypeEnum.optional(),
    priority: exports.notificationPriorityEnum.optional(),
    startDate: zod_1.z.string().datetime().optional(),
    endDate: zod_1.z.string().datetime().optional(),
});
// Preferences schemas
exports.notificationChannelSchema = zod_1.z.object({
    enabled: zod_1.z.boolean().default(true),
    types: zod_1.z.array(exports.notificationTypeEnum).default([]),
});
exports.notificationPreferencesSchema = zod_1.z.object({
    email: exports.notificationChannelSchema.default({
        enabled: true,
        types: ["SYSTEM_ALERT", "BILLING_FAILED", "SUBSCRIPTION_RENEWED"],
    }),
    push: exports.notificationChannelSchema.default({
        enabled: false,
        types: [],
    }),
    inApp: exports.notificationChannelSchema.default({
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
    digestFrequency: zod_1.z
        .enum(["REALTIME", "HOURLY", "DAILY", "WEEKLY"])
        .default("DAILY"),
    quietHours: zod_1.z
        .object({
        start: zod_1.z
            .string()
            .regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Must be HH:MM format"),
        end: zod_1.z
            .string()
            .regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/, "Must be HH:MM format"),
        enabled: zod_1.z.boolean().default(false),
    })
        .optional(),
});
exports.updatePreferencesSchema = exports.notificationPreferencesSchema.partial();
