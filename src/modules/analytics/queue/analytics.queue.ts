// src/modules/analytics/queue/analytics.queue.ts
import { Queue } from "bullmq";
import { getRedisConnection } from "@lib/redis";
import logger from "@lib/logger";

const redis = getRedisConnection();

export const analyticsExportQueue = redis
  ? new Queue("analytics-exports", {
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

// Dead Letter Queue for failed analytics jobs
export const failedAnalyticsQueue = redis
  ? new Queue("failed-analytics-exports", {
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
    { type: "queue_initialized", queue: "analytics-exports" },
    "Analytics export queue initialized",
  );
} else {
  logger.warn("Redis unavailable — analytics export queue disabled");
}
