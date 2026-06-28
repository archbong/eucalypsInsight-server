"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationWorker = void 0;
// src/modules/notifications/queue/notification.worker.ts
const bullmq_1 = require("bullmq");
const redis_1 = require("@lib/redis");
const email_provider_1 = require("../providers/email.provider");
const notification_queue_1 = require("./notification.queue");
const logger_1 = __importDefault(require("@lib/logger"));
const connection = (0, redis_1.getRedisConnection)();
exports.notificationWorker = connection
    ? new bullmq_1.Worker("notifications", async (job) => {
        const data = job.data;
        logger_1.default.info({
            type: "queue_job_start",
            jobId: job.id,
            jobType: data.type,
            queue: "notifications",
        }, `Notification job ${job.id} started`);
        switch (data.type) {
            case "SEND_EMAIL":
                await email_provider_1.emailProvider.send({
                    to: data.to,
                    subject: data.subject,
                    html: data.html,
                });
                break;
            default:
                throw new Error(`Unknown job type: ${data.type}`);
        }
        logger_1.default.info({
            type: "queue_job_complete",
            jobId: job.id,
            jobType: data.type,
            queue: "notifications",
        }, `Notification job ${job.id} completed`);
    }, {
        connection,
        concurrency: 5,
    })
    : null;
if (exports.notificationWorker) {
    exports.notificationWorker.on("failed", async (job, err) => {
        if (!job)
            return;
        logger_1.default.error({
            type: "queue_job_failed",
            jobId: job.id,
            queue: "notifications",
            attemptsMade: job.attemptsMade,
            err: err,
            payload: job.data,
        }, `Notification job ${job.id} failed after ${job.attemptsMade} attempts`);
        // Move to Dead Letter Queue if all retries exhausted
        if (job.attemptsMade >= (job.opts.attempts || 5)) {
            try {
                if (notification_queue_1.failedNotificationQueue) {
                    await notification_queue_1.failedNotificationQueue.add(job.name, {
                        originalJobId: job.id,
                        originalQueue: "notifications",
                        data: job.data,
                        error: err.message,
                        failedAt: new Date().toISOString(),
                    }, {
                        attempts: 1,
                    });
                    logger_1.default.info({ type: "dlq_move", jobId: job.id, queue: "failed-notifications" }, `Job ${job.id} moved to DLQ`);
                }
            }
            catch (dlqError) {
                logger_1.default.error({ err: dlqError, jobId: job.id }, "Failed to move job to DLQ");
            }
        }
    });
    exports.notificationWorker.on("completed", (job) => {
        if (!job)
            return;
        logger_1.default.info({
            type: "queue_job_completed",
            jobId: job.id,
            queue: "notifications",
        }, `Notification job ${job.id} completed successfully`);
    });
    logger_1.default.info({ type: "worker_initialized", queue: "notifications" }, "Notification worker initialized");
}
else {
    logger_1.default.warn("Redis unavailable — notification worker disabled");
}
