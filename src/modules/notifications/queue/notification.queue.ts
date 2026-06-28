// src/modules/notifications/queue/notification.queue.ts
import { Queue } from "bullmq";
import { getRedisConnection } from "@lib/redis";
import logger from "@lib/logger";

const redis = getRedisConnection();

export const notificationQueue = redis
  ? new Queue("notifications", {
      connection: redis,
      defaultJobOptions: {
        attempts: 5,
        backoff: {
          type: "exponential",
          delay: 5000,
        },
        removeOnComplete: {
          age: 3600 * 24,
          count: 100,
        },
        removeOnFail: {
          age: 3600 * 24 * 7,
        },
      },
    })
  : null;

// Dead Letter Queue for failed jobs
export const failedNotificationQueue = redis
  ? new Queue("failed-notifications", {
      connection: redis,
      defaultJobOptions: {
        attempts: 1,
        removeOnComplete: {
          age: 3600 * 24 * 30,
        },
      },
    })
  : null;

if (redis) {
  logger.info(
    { type: "queue_initialized", queue: "notifications" },
    "Notification queue initialized",
  );
} else {
  logger.warn("Redis unavailable — notification queue disabled");
}
