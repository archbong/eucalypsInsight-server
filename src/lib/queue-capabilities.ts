import { notificationQueue, failedNotificationQueue } from "src/modules/notifications/queue/notification.queue";
import { analyticsExportQueue, failedAnalyticsQueue } from "src/modules/analytics/queue/analytics.queue";
import { isRedisConnected, isRedisEnabled } from "./redis";

/**
 * Centralized queue capability flags.
 * Frontend and admin panels can read these to know which async features are available.
 */
export const queueCapabilities = {
  /** Whether any Redis-based queues are available */
  available: isRedisEnabled() && isRedisConnected(),

  /** Individual queue status */
  notifications: notificationQueue !== null,
  analyticsExports: analyticsExportQueue !== null,
  failedNotifications: failedNotificationQueue !== null,
  failedAnalytics: failedAnalyticsQueue !== null,

  /** Convenience groupings */
  email: notificationQueue !== null,
  exports: analyticsExportQueue !== null,

  /** Detailed status */
  details: {
    redisEnabled: isRedisEnabled(),
    redisConnected: isRedisConnected(),
    queues: {
      notifications: notificationQueue !== null ? "active" : "disabled",
      analyticsExports: analyticsExportQueue !== null ? "active" : "disabled",
      failedNotifications: failedNotificationQueue !== null ? "active" : "disabled",
      failedAnalytics: failedAnalyticsQueue !== null ? "active" : "disabled",
    },
  },
};
