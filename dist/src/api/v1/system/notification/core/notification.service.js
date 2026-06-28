"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationService = void 0;
const prisma_1 = require("@lib/prisma");
const audit_service_1 = require("@v1/system/audit/audit.service");
const client_1 = require("@prisma/client");
const preference_resolver_1 = require("src/modules/notifications/utils/preference-resolver");
const notification_queue_1 = require("src/modules/notifications/queue/notification.queue");
const notification_limiter_1 = require("src/modules/notifications/utils/notification-limiter");
const logger_1 = __importDefault(require("@lib/logger"));
exports.notificationService = {
    // ── Notifications ─────────────────────────────────────────────────────────
    async getNotifications(organizationId, userId, query) {
        const { page = 1, limit = 50, unreadOnly, archived, type, priority, startDate, endDate, } = query;
        const where = {
            organizationId,
            userId,
        };
        if (unreadOnly) {
            where.isRead = false;
        }
        if (archived !== undefined) {
            where.isArchived = archived;
        }
        if (type) {
            where.type = type;
        }
        if (priority) {
            where.priority = priority;
        }
        if (startDate || endDate) {
            where.createdAt = {};
            if (startDate) {
                where.createdAt.gte = new Date(startDate);
            }
            if (endDate) {
                where.createdAt.lte = new Date(endDate);
            }
        }
        const skip = (page - 1) * limit;
        const take = limit;
        const [notifications, total] = await Promise.all([
            prisma_1.prisma.notification.findMany({
                where,
                orderBy: { createdAt: "desc" },
                skip,
                take,
            }),
            prisma_1.prisma.notification.count({ where }),
        ]);
        return {
            items: notifications,
            total,
            page,
            limit,
            hasNext: skip + take < total,
            hasPrev: page > 1,
        };
    },
    async getNotification(organizationId, userId, notificationId) {
        return prisma_1.prisma.notification.findFirst({
            where: {
                id: notificationId,
                organizationId,
                userId,
            },
        });
    },
    async createNotification(input, organizationId, userId) {
        const notification = await prisma_1.prisma.notification.create({
            data: {
                ...input,
                organizationId,
                userId,
                data: input.data ?? client_1.Prisma.JsonNull,
                expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
            },
        });
        await audit_service_1.auditService.log({
            action: "CREATED",
            entity: "Notification",
            entityId: notification.id,
            organizationId,
            userId,
        });
        return notification;
    },
    async createFromTemplate(params) {
        const { organizationId, userId, template, data, event } = params;
        const [user, preferences] = await Promise.all([
            prisma_1.prisma.user.findUnique({ where: { id: userId } }),
            prisma_1.prisma.notificationPreference.findMany({
                where: { userId, organizationId },
            }),
        ]);
        if (!user)
            return;
        const channels = (0, preference_resolver_1.resolveChannels)({
            templateChannels: template.channels,
            preferences,
            event,
        });
        if (channels.length === 0)
            return;
        if (channels.includes("email") && user.email) {
            // ── Rate limiting (Phase 5) ───────────────────────
            if (!(0, notification_limiter_1.checkOrgEmailLimit)(organizationId)) {
                logger_1.default.warn({
                    type: "email_rate_limit_blocked",
                    organizationId,
                    userId,
                    event,
                }, `Email blocked due to org rate limit`);
                return;
            }
            // ── Deduplication (Phase 5) ───────────────────────
            const dedupKey = `${organizationId}:${userId}:${event}`;
            if (!(0, notification_limiter_1.checkDuplicateNotification)(dedupKey)) {
                return;
            }
            if (notification_queue_1.notificationQueue) {
                await notification_queue_1.notificationQueue.add("send-email", {
                    jobId: `${user.id}-${event}-${Date.now()}`,
                    type: "SEND_EMAIL",
                    to: user.email,
                    subject: template.email.subject,
                    html: template.email.html(data),
                }, {
                    attempts: 5,
                    backoff: { type: "exponential", delay: 2000 },
                });
            }
        }
        // ── IN-APP NOTIFICATION ─────────────────────────
        if (channels.includes("in_app")) {
            await prisma_1.prisma.notification.create({
                data: {
                    organizationId,
                    userId,
                    title: template.in_app.title,
                    message: template.in_app.body(data),
                    type: "SYSTEM_ALERT",
                },
            });
        }
    },
    async markAsRead(organizationId, userId, input) {
        const { notificationIds, markAll } = input;
        const where = {
            organizationId,
            userId,
            isRead: false,
        };
        if (!markAll && notificationIds && notificationIds.length > 0) {
            where.id = { in: notificationIds };
        }
        const result = await prisma_1.prisma.notification.updateMany({
            where,
            data: {
                isRead: true,
                readAt: new Date(),
            },
        });
        return result.count;
    },
    async markAllAsRead(organizationId, userId) {
        const result = await prisma_1.prisma.notification.updateMany({
            where: {
                organizationId,
                userId,
                isRead: false,
            },
            data: {
                isRead: true,
                readAt: new Date(),
            },
        });
        return result.count;
    },
    async archiveNotifications(organizationId, userId, input) {
        const { notificationIds, archiveAll } = input;
        const where = {
            organizationId,
            userId,
            isArchived: false,
        };
        if (!archiveAll && notificationIds && notificationIds.length > 0) {
            where.id = { in: notificationIds };
        }
        const result = await prisma_1.prisma.notification.updateMany({
            where,
            data: {
                isArchived: true,
                archivedAt: new Date(),
            },
        });
        return result.count;
    },
    async deleteNotification(organizationId, userId, notificationId) {
        const notification = await prisma_1.prisma.notification.findFirst({
            where: {
                id: notificationId,
                organizationId,
                userId,
            },
        });
        if (!notification) {
            throw new Error("Notification not found");
        }
        await prisma_1.prisma.notification.delete({
            where: { id: notificationId },
        });
        await audit_service_1.auditService.log({
            action: "DELETED",
            entity: "Notification",
            entityId: notificationId,
            organizationId,
            userId,
        });
    },
    async deleteArchived(organizationId, userId) {
        const result = await prisma_1.prisma.notification.deleteMany({
            where: {
                organizationId,
                userId,
                isArchived: true,
            },
        });
        return result.count;
    },
    // ── Preferences ───────────────────────────────────────────────────────────
    async getPreferences(organizationId, userId) {
        const preferences = await prisma_1.prisma.notificationPreference.findFirst({
            where: { organizationId, userId },
        });
        if (!preferences) {
            return {
                email: {
                    enabled: true,
                    types: ["SYSTEM_ALERT", "BILLING_FAILED", "SUBSCRIPTION_RENEWED"],
                },
                push: { enabled: false, types: [] },
                inApp: {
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
                },
                digestFrequency: "DAILY",
            };
        }
        return {
            email: {
                enabled: preferences.emailEnabled,
                types: ["SYSTEM_ALERT", "BILLING_FAILED", "SUBSCRIPTION_RENEWED"],
            },
            push: { enabled: false, types: [] },
            inApp: {
                enabled: preferences.inAppEnabled,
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
            },
            digestFrequency: "DAILY",
        };
    },
    async updatePreferences(organizationId, userId, input) {
        let preferences = await prisma_1.prisma.notificationPreference.findFirst({
            where: { organizationId, userId },
        });
        if (preferences) {
            preferences = await prisma_1.prisma.notificationPreference.update({
                where: { id: preferences.id },
                data: {
                    emailEnabled: input.email?.enabled ?? preferences.emailEnabled,
                    inAppEnabled: input.inApp?.enabled ?? preferences.inAppEnabled,
                },
            });
        }
        else {
            preferences = await prisma_1.prisma.notificationPreference.create({
                data: {
                    organizationId,
                    userId,
                    emailEnabled: input.email?.enabled ?? true,
                    inAppEnabled: input.inApp?.enabled ?? true,
                },
            });
        }
        return {
            email: {
                enabled: preferences.emailEnabled,
                types: ["SYSTEM_ALERT", "BILLING_FAILED", "SUBSCRIPTION_RENEWED"],
            },
            push: { enabled: false, types: [] },
            inApp: {
                enabled: preferences.inAppEnabled,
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
            },
            digestFrequency: input.digestFrequency || "DAILY",
        };
    },
    // ── Statistics ────────────────────────────────────────────────────────────
    async getStats(organizationId, userId) {
        const [total, unread, archived, byType, byPriority] = await Promise.all([
            prisma_1.prisma.notification.count({ where: { organizationId, userId } }),
            prisma_1.prisma.notification.count({
                where: { organizationId, userId, isRead: false },
            }),
            prisma_1.prisma.notification.count({
                where: { organizationId, userId, isArchived: true },
            }),
            prisma_1.prisma.notification.groupBy({
                by: ["type"],
                where: { organizationId, userId },
                _count: true,
            }),
            prisma_1.prisma.notification.groupBy({
                by: ["priority"],
                where: { organizationId, userId },
                _count: true,
            }),
        ]);
        const byTypeMap = {};
        byType.forEach((item) => {
            byTypeMap[item.type] = item._count;
        });
        const byPriorityMap = {};
        byPriority.forEach((item) => {
            byPriorityMap[item.priority] = item._count;
        });
        return {
            total,
            unread,
            archived,
            byType: byTypeMap,
            byPriority: byPriorityMap,
        };
    },
    async getUnreadCount(organizationId, userId) {
        const count = await prisma_1.prisma.notification.count({
            where: {
                organizationId,
                userId,
                isRead: false,
            },
        });
        return count;
    },
};
