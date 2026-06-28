import { prisma } from "@lib/prisma";
import { auditService } from "@v1/system/audit/audit.service";
import { Prisma } from "@prisma/client";
import {
  CreateNotificationInput,
  MarkAsReadInput,
  ArchiveNotificationsInput,
  NotificationQueryInput,
  NotificationPreferencesInput,
} from "../notification.validator";
import { emailProvider } from "src/modules/notifications/providers/email.provider";
import { resolveChannels } from "src/modules/notifications/utils/preference-resolver";
import { notificationQueue } from "src/modules/notifications/queue/notification.queue";
import {
  checkOrgEmailLimit,
  checkDuplicateNotification,
} from "src/modules/notifications/utils/notification-limiter";
import logger from "@lib/logger";

export const notificationService = {
  // ── Notifications ─────────────────────────────────────────────────────────
  async getNotifications(
    organizationId: string,
    userId: string,
    query: NotificationQueryInput,
  ) {
    const {
      page = 1,
      limit = 50,
      unreadOnly,
      archived,
      type,
      priority,
      startDate,
      endDate,
    } = query;

    const where: any = {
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
      prisma.notification.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip,
        take,
      }),
      prisma.notification.count({ where }),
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

  async getNotification(
    organizationId: string,
    userId: string,
    notificationId: string,
  ) {
    return prisma.notification.findFirst({
      where: {
        id: notificationId,
        organizationId,
        userId,
      },
    });
  },

  async createNotification(
    input: CreateNotificationInput,
    organizationId: string,
    userId: string,
  ) {
    const notification = await prisma.notification.create({
      data: {
        ...input,
        organizationId,
        userId,
        data: input.data ?? Prisma.JsonNull,
        expiresAt: input.expiresAt ? new Date(input.expiresAt) : null,
      },
    });

    await auditService.log({
      action: "CREATED",
      entity: "Notification",
      entityId: notification.id,
      organizationId,
      userId,
    });

    return notification;
  },

  async createFromTemplate(params: {
    organizationId: string;
    userId: string;
    template: any;
    data: any;
    event: string;
  }) {
    const { organizationId, userId, template, data, event } = params;

    const [user, preferences] = await Promise.all([
      prisma.user.findUnique({ where: { id: userId } }),
      prisma.notificationPreference.findMany({
        where: { userId, organizationId },
      }),
    ]);

    if (!user) return;

    const channels = resolveChannels({
      templateChannels: template.channels,
      preferences,
      event,
    });

    if (channels.length === 0) return;

    if (channels.includes("email") && user.email) {
      // ── Rate limiting (Phase 5) ───────────────────────
      if (!checkOrgEmailLimit(organizationId)) {
        logger.warn(
          {
            type: "email_rate_limit_blocked",
            organizationId,
            userId,
            event,
          },
          `Email blocked due to org rate limit`,
        );
        return;
      }

      // ── Deduplication (Phase 5) ───────────────────────
      const dedupKey = `${organizationId}:${userId}:${event}`;
      if (!checkDuplicateNotification(dedupKey)) {
        return;
      }

      if (notificationQueue) {
        await notificationQueue.add(
          "send-email",
          {
            jobId: `${user.id}-${event}-${Date.now()}`,
            type: "SEND_EMAIL",
            to: user.email,
            subject: template.email.subject,
            html: template.email.html(data),
          },
          {
            attempts: 5,
            backoff: { type: "exponential", delay: 2000 },
          },
        );
      }
    }

    // ── IN-APP NOTIFICATION ─────────────────────────
    if (channels.includes("in_app")) {
      await prisma.notification.create({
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

  async markAsRead(
    organizationId: string,
    userId: string,
    input: MarkAsReadInput,
  ) {
    const { notificationIds, markAll } = input;

    const where: any = {
      organizationId,
      userId,
      isRead: false,
    };

    if (!markAll && notificationIds && notificationIds.length > 0) {
      where.id = { in: notificationIds };
    }

    const result = await prisma.notification.updateMany({
      where,
      data: {
        isRead: true,
        readAt: new Date(),
      },
    });

    return result.count;
  },

  async markAllAsRead(organizationId: string, userId: string) {
    const result = await prisma.notification.updateMany({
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

  async archiveNotifications(
    organizationId: string,
    userId: string,
    input: ArchiveNotificationsInput,
  ) {
    const { notificationIds, archiveAll } = input;

    const where: any = {
      organizationId,
      userId,
      isArchived: false,
    };

    if (!archiveAll && notificationIds && notificationIds.length > 0) {
      where.id = { in: notificationIds };
    }

    const result = await prisma.notification.updateMany({
      where,
      data: {
        isArchived: true,
        archivedAt: new Date(),
      },
    });

    return result.count;
  },

  async deleteNotification(
    organizationId: string,
    userId: string,
    notificationId: string,
  ) {
    const notification = await prisma.notification.findFirst({
      where: {
        id: notificationId,
        organizationId,
        userId,
      },
    });

    if (!notification) {
      throw new Error("Notification not found");
    }

    await prisma.notification.delete({
      where: { id: notificationId },
    });

    await auditService.log({
      action: "DELETED",
      entity: "Notification",
      entityId: notificationId,
      organizationId,
      userId,
    });
  },

  async deleteArchived(organizationId: string, userId: string) {
    const result = await prisma.notification.deleteMany({
      where: {
        organizationId,
        userId,
        isArchived: true,
      },
    });

    return result.count;
  },

  // ── Preferences ───────────────────────────────────────────────────────────
  async getPreferences(organizationId: string, userId: string) {
    const preferences = await prisma.notificationPreference.findFirst({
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
        digestFrequency: "DAILY" as const,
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
      digestFrequency: "DAILY" as const,
    };
  },

  async updatePreferences(
    organizationId: string,
    userId: string,
    input: Partial<NotificationPreferencesInput>,
  ) {
    let preferences = await prisma.notificationPreference.findFirst({
      where: { organizationId, userId },
    });

    if (preferences) {
      preferences = await prisma.notificationPreference.update({
        where: { id: preferences.id },
        data: {
          emailEnabled: input.email?.enabled ?? preferences.emailEnabled,
          inAppEnabled: input.inApp?.enabled ?? preferences.inAppEnabled,
        },
      });
    } else {
      preferences = await prisma.notificationPreference.create({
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
  async getStats(organizationId: string, userId: string) {
    const [total, unread, archived, byType, byPriority] = await Promise.all([
      prisma.notification.count({ where: { organizationId, userId } }),
      prisma.notification.count({
        where: { organizationId, userId, isRead: false },
      }),
      prisma.notification.count({
        where: { organizationId, userId, isArchived: true },
      }),
      prisma.notification.groupBy({
        by: ["type"],
        where: { organizationId, userId },
        _count: true,
      }),
      prisma.notification.groupBy({
        by: ["priority"],
        where: { organizationId, userId },
        _count: true,
      }),
    ]);

    const byTypeMap: Record<string, number> = {};
    byType.forEach((item) => {
      byTypeMap[item.type] = item._count;
    });

    const byPriorityMap: Record<string, number> = {};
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

  async getUnreadCount(organizationId: string, userId: string) {
    const count = await prisma.notification.count({
      where: {
        organizationId,
        userId,
        isRead: false,
      },
    });

    return count;
  },
};
