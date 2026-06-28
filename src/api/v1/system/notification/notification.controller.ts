import { Request, Response, NextFunction } from "express";
import { notificationService } from "./core/notification.service";
import {
  createNotificationSchema,
  markAsReadSchema,
  archiveNotificationsSchema,
  notificationQuerySchema,
  updatePreferencesSchema,
} from "./notification.validator";
import { HttpResponse } from "@shared/http/response";
import { zodFieldError } from "@shared/utils/zodFieldError.util";
import logger from "@lib/logger";

export const notificationController = {
  // ── Notifications ─────────────────────────────────────────────────────────
  async getNotifications(req: Request, res: Response, next: NextFunction) {
    const result = notificationQuerySchema.safeParse(req.query);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Validation failed",
        zodFieldError(result),
      );
    }
    try {
      const notifications = await notificationService.getNotifications(
        req.org!.id,
        req.auth!.userId,
        result.data,
      );
      logger.info({ type: "notifications_fetched" }, "Fetched notifications");
      return HttpResponse.success(res, notifications);
    } catch (err) {
      next(err);
    }
  },

  async getNotification(req: Request, res: Response, next: NextFunction) {
    try {
      const notification = await notificationService.getNotification(
        req.org!.id,
        req.auth!.userId,
        req.params.notificationId as string,
      );
      if (!notification) {
        return HttpResponse.notFound(res, "Notification not found");
      }
      return HttpResponse.success(res, notification);
    } catch (err) {
      next(err);
    }
  },

  async createNotification(req: Request, res: Response, next: NextFunction) {
    const result = createNotificationSchema.safeParse(req.body);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Validation failed",
        zodFieldError(result),
      );
    }
    try {
      const notification = await notificationService.createNotification(
        result.data,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.created(res, notification);
    } catch (err) {
      next(err);
    }
  },

  async markAsRead(req: Request, res: Response, next: NextFunction) {
    const result = markAsReadSchema.safeParse(req.body);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Validation failed",
        zodFieldError(result),
      );
    }
    try {
      const count = await notificationService.markAsRead(
        req.org!.id,
        req.auth!.userId,
        result.data,
      );
      return HttpResponse.success(res, { count });
    } catch (err) {
      next(err);
    }
  },

  async markAllAsRead(req: Request, res: Response, next: NextFunction) {
    try {
      const count = await notificationService.markAllAsRead(
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.success(res, { count });
    } catch (err) {
      next(err);
    }
  },

  async archiveNotifications(req: Request, res: Response, next: NextFunction) {
    const result = archiveNotificationsSchema.safeParse(req.body);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Validation failed",
        zodFieldError(result),
      );
    }
    try {
      const count = await notificationService.archiveNotifications(
        req.org!.id,
        req.auth!.userId,
        result.data,
      );
      return HttpResponse.success(res, { count });
    } catch (err) {
      next(err);
    }
  },

  async deleteNotification(req: Request, res: Response, next: NextFunction) {
    try {
      await notificationService.deleteNotification(
        req.org!.id,
        req.auth!.userId,
        req.params.notificationId as string,
      );
      return HttpResponse.success(res, { message: "Notification deleted" });
    } catch (err) {
      next(err);
    }
  },

  async deleteArchived(req: Request, res: Response, next: NextFunction) {
    try {
      const count = await notificationService.deleteArchived(
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.success(res, { count });
    } catch (err) {
      next(err);
    }
  },

  // ── Preferences ───────────────────────────────────────────────────────────
  async getPreferences(req: Request, res: Response, next: NextFunction) {
    try {
      const preferences = await notificationService.getPreferences(
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.success(res, preferences);
    } catch (err) {
      next(err);
    }
  },

  async updatePreferences(req: Request, res: Response, next: NextFunction) {
    const result = updatePreferencesSchema.safeParse(req.body);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Validation failed",
        zodFieldError(result),
      );
    }
    try {
      const preferences = await notificationService.updatePreferences(
        req.org!.id,
        req.auth!.userId,
        result.data as any,
      );
      return HttpResponse.success(res, preferences);
    } catch (err) {
      next(err);
    }
  },

  // ── Statistics ────────────────────────────────────────────────────────────
  async getStats(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await notificationService.getStats(
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.success(res, stats);
    } catch (err) {
      next(err);
    }
  },

  async getUnreadCount(req: Request, res: Response, next: NextFunction) {
    try {
      const count = await notificationService.getUnreadCount(
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.success(res, { count });
    } catch (err) {
      next(err);
    }
  },
};
