"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.queueCapabilities = void 0;
const notification_queue_1 = require("src/modules/notifications/queue/notification.queue");
const analytics_queue_1 = require("src/modules/analytics/queue/analytics.queue");
const redis_1 = require("./redis");
/**
 * Centralized queue capability flags.
 * Frontend and admin panels can read these to know which async features are available.
 */
exports.queueCapabilities = {
    /** Whether any Redis-based queues are available */
    available: (0, redis_1.isRedisEnabled)() && (0, redis_1.isRedisConnected)(),
    /** Individual queue status */
    notifications: notification_queue_1.notificationQueue !== null,
    analyticsExports: analytics_queue_1.analyticsExportQueue !== null,
    failedNotifications: notification_queue_1.failedNotificationQueue !== null,
    failedAnalytics: analytics_queue_1.failedAnalyticsQueue !== null,
    /** Convenience groupings */
    email: notification_queue_1.notificationQueue !== null,
    exports: analytics_queue_1.analyticsExportQueue !== null,
    /** Detailed status */
    details: {
        redisEnabled: (0, redis_1.isRedisEnabled)(),
        redisConnected: (0, redis_1.isRedisConnected)(),
        queues: {
            notifications: notification_queue_1.notificationQueue !== null ? "active" : "disabled",
            analyticsExports: analytics_queue_1.analyticsExportQueue !== null ? "active" : "disabled",
            failedNotifications: notification_queue_1.failedNotificationQueue !== null ? "active" : "disabled",
            failedAnalytics: analytics_queue_1.failedAnalyticsQueue !== null ? "active" : "disabled",
        },
    },
};
