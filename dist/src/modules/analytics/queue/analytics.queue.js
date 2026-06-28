"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.failedAnalyticsQueue = exports.analyticsExportQueue = void 0;
// src/modules/analytics/queue/analytics.queue.ts
const bullmq_1 = require("bullmq");
const redis_1 = require("@lib/redis");
const logger_1 = __importDefault(require("@lib/logger"));
const redis = (0, redis_1.getRedisConnection)();
exports.analyticsExportQueue = redis
    ? new bullmq_1.Queue("analytics-exports", {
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
exports.failedAnalyticsQueue = redis
    ? new bullmq_1.Queue("failed-analytics-exports", {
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
    logger_1.default.info({ type: "queue_initialized", queue: "analytics-exports" }, "Analytics export queue initialized");
}
else {
    logger_1.default.warn("Redis unavailable — analytics export queue disabled");
}
