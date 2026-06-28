"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.failedNotificationQueue = exports.notificationQueue = void 0;
// src/modules/notifications/queue/notification.queue.ts
const bullmq_1 = require("bullmq");
const redis_1 = require("@lib/redis");
const logger_1 = __importDefault(require("@lib/logger"));
const redis = (0, redis_1.getRedisConnection)();
exports.notificationQueue = redis
    ? new bullmq_1.Queue("notifications", {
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
exports.failedNotificationQueue = redis
    ? new bullmq_1.Queue("failed-notifications", {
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
    logger_1.default.info({ type: "queue_initialized", queue: "notifications" }, "Notification queue initialized");
}
else {
    logger_1.default.warn("Redis unavailable — notification queue disabled");
}
