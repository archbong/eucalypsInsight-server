// src/modules/notifications/queue/notification.worker.ts
import { Worker } from "bullmq";
import { getRedisConnection } from "@lib/redis";
import { emailProvider } from "../providers/email.provider";
import { failedNotificationQueue } from "./notification.queue";
import logger from "@lib/logger";

const connection = getRedisConnection();

export const notificationWorker = connection
  ? new Worker(
      "notifications",
      async (job) => {
        const data = job.data;

        logger.info(
          {
            type: "queue_job_start",
            jobId: job.id,
            jobType: data.type,
            queue: "notifications",
          },
          `Notification job ${job.id} started`,
        );

        switch (data.type) {
          case "SEND_EMAIL":
            await emailProvider.send({
              to: data.to,
              subject: data.subject,
              html: data.html,
            });
            break;

          default:
            throw new Error(`Unknown job type: ${data.type}`);
        }

        logger.info(
          {
            type: "queue_job_complete",
            jobId: job.id,
            jobType: data.type,
            queue: "notifications",
          },
          `Notification job ${job.id} completed`,
        );
      },
      {
        connection,
        concurrency: 5,
      },
    )
  : null;

if (notificationWorker) {
  notificationWorker.on("failed", async (job, err) => {
    if (!job) return;

    logger.error(
      {
        type: "queue_job_failed",
        jobId: job.id,
        queue: "notifications",
        attemptsMade: job.attemptsMade,
        err: err,
        payload: job.data,
      },
      `Notification job ${job.id} failed after ${job.attemptsMade} attempts`,
    );

    // Move to Dead Letter Queue if all retries exhausted
    if (job.attemptsMade >= (job.opts.attempts || 5)) {
      try {
        if (failedNotificationQueue) {
          await failedNotificationQueue.add(
            job.name,
            {
              originalJobId: job.id,
              originalQueue: "notifications",
              data: job.data,
              error: err.message,
              failedAt: new Date().toISOString(),
            },
            {
              attempts: 1,
            },
          );
          logger.info(
            { type: "dlq_move", jobId: job.id, queue: "failed-notifications" },
            `Job ${job.id} moved to DLQ`,
          );
        }
      } catch (dlqError: any) {
        logger.error(
          { err: dlqError, jobId: job.id },
          "Failed to move job to DLQ",
        );
      }
    }
  });

  notificationWorker.on("completed", (job) => {
    if (!job) return;
    logger.info(
      {
        type: "queue_job_completed",
        jobId: job.id,
        queue: "notifications",
      },
      `Notification job ${job.id} completed successfully`,
    );
  });

  logger.info(
    { type: "worker_initialized", queue: "notifications" },
    "Notification worker initialized",
  );
} else {
  logger.warn("Redis unavailable — notification worker disabled");
}
