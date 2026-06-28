// src/modules/imports/queue/import.queue.ts
import { Queue } from "bullmq";
import { getRedisConnection } from "@lib/redis";
import logger from "@lib/logger";

const redis = getRedisConnection();

export const importQueue = redis
  ? new Queue("process-import", {
      connection: redis,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: "exponential", delay: 2000 },
        removeOnComplete: { age: 3600 * 24, count: 100 },
        removeOnFail: { age: 3600 * 24 * 7 },
      },
    })
  : null;

if (redis) {
  logger.info({ type: "queue_initialized", queue: "process-import" }, "Import queue initialized");
} else {
  logger.warn("Redis unavailable — import queue disabled");
}
