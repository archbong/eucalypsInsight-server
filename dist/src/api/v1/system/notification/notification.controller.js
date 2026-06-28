"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationController = void 0;
const notification_service_1 = require("./core/notification.service");
const notification_validator_1 = require("./notification.validator");
const response_1 = require("@shared/http/response");
const zodFieldError_util_1 = require("@shared/utils/zodFieldError.util");
const logger_1 = __importDefault(require("@lib/logger"));
exports.notificationController = {
    // ── Notifications ─────────────────────────────────────────────────────────
    async getNotifications(req, res, next) {
        const result = notification_validator_1.notificationQuerySchema.safeParse(req.query);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Validation failed", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const notifications = await notification_service_1.notificationService.getNotifications(req.org.id, req.auth.userId, result.data);
            logger_1.default.info({ type: "notifications_fetched" }, "Fetched notifications");
            return response_1.HttpResponse.success(res, notifications);
        }
        catch (err) {
            next(err);
        }
    },
    async getNotification(req, res, next) {
        try {
            const notification = await notification_service_1.notificationService.getNotification(req.org.id, req.auth.userId, req.params.notificationId);
            if (!notification) {
                return response_1.HttpResponse.notFound(res, "Notification not found");
            }
            return response_1.HttpResponse.success(res, notification);
        }
        catch (err) {
            next(err);
        }
    },
    async createNotification(req, res, next) {
        const result = notification_validator_1.createNotificationSchema.safeParse(req.body);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Validation failed", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const notification = await notification_service_1.notificationService.createNotification(result.data, req.org.id, req.auth.userId);
            return response_1.HttpResponse.created(res, notification);
        }
        catch (err) {
            next(err);
        }
    },
    async markAsRead(req, res, next) {
        const result = notification_validator_1.markAsReadSchema.safeParse(req.body);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Validation failed", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const count = await notification_service_1.notificationService.markAsRead(req.org.id, req.auth.userId, result.data);
            return response_1.HttpResponse.success(res, { count });
        }
        catch (err) {
            next(err);
        }
    },
    async markAllAsRead(req, res, next) {
        try {
            const count = await notification_service_1.notificationService.markAllAsRead(req.org.id, req.auth.userId);
            return response_1.HttpResponse.success(res, { count });
        }
        catch (err) {
            next(err);
        }
    },
    async archiveNotifications(req, res, next) {
        const result = notification_validator_1.archiveNotificationsSchema.safeParse(req.body);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Validation failed", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const count = await notification_service_1.notificationService.archiveNotifications(req.org.id, req.auth.userId, result.data);
            return response_1.HttpResponse.success(res, { count });
        }
        catch (err) {
            next(err);
        }
    },
    async deleteNotification(req, res, next) {
        try {
            await notification_service_1.notificationService.deleteNotification(req.org.id, req.auth.userId, req.params.notificationId);
            return response_1.HttpResponse.success(res, { message: "Notification deleted" });
        }
        catch (err) {
            next(err);
        }
    },
    async deleteArchived(req, res, next) {
        try {
            const count = await notification_service_1.notificationService.deleteArchived(req.org.id, req.auth.userId);
            return response_1.HttpResponse.success(res, { count });
        }
        catch (err) {
            next(err);
        }
    },
    // ── Preferences ───────────────────────────────────────────────────────────
    async getPreferences(req, res, next) {
        try {
            const preferences = await notification_service_1.notificationService.getPreferences(req.org.id, req.auth.userId);
            return response_1.HttpResponse.success(res, preferences);
        }
        catch (err) {
            next(err);
        }
    },
    async updatePreferences(req, res, next) {
        const result = notification_validator_1.updatePreferencesSchema.safeParse(req.body);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Validation failed", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const preferences = await notification_service_1.notificationService.updatePreferences(req.org.id, req.auth.userId, result.data);
            return response_1.HttpResponse.success(res, preferences);
        }
        catch (err) {
            next(err);
        }
    },
    // ── Statistics ────────────────────────────────────────────────────────────
    async getStats(req, res, next) {
        try {
            const stats = await notification_service_1.notificationService.getStats(req.org.id, req.auth.userId);
            return response_1.HttpResponse.success(res, stats);
        }
        catch (err) {
            next(err);
        }
    },
    async getUnreadCount(req, res, next) {
        try {
            const count = await notification_service_1.notificationService.getUnreadCount(req.org.id, req.auth.userId);
            return response_1.HttpResponse.success(res, { count });
        }
        catch (err) {
            next(err);
        }
    },
};
