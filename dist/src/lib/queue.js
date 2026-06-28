"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getQueue = getQueue;
exports.enqueue = enqueue;
exports.getQueueMetrics = getQueueMetrics;
exports.closeAllQueues = closeAllQueues;
const bullmq_1 = require("bullmq");
const redis_1 = require("./redis");
const logger_1 = __importDefault(require("./logger"));
const connection = (0, redis_1.getRedisConnection)();
// Queue definitions with retry policies
const queueConfigs = {
    "send-email": {
        retries: 3,
        backoff: { type: "exponential", delay: 1000 },
    },
    "dispatch-notification": {
        retries: 3,
        backoff: { type: "exponential", delay: 500 },
    },
    "generate-export": {
        retries: 2,
        backoff: { type: "fixed", delay: 5000 },
    },
    "process-import": {
        retries: 2,
        backoff: { type: "fixed", delay: 5000 },
    },
    "deliver-webhook": {
        retries: 5,
        backoff: { type: "exponential", delay: 2000 },
    },
    "aggregate-analytics": {
        retries: 1,
        backoff: { type: "fixed", delay: 60000 },
    },
};
const queues = {};
function getQueue(name) {
    if (!connection) {
        logger_1.default.warn({ queue: name }, "Redis not available — cannot create queue");
        return null;
    }
    if (!queues[name]) {
        queues[name] = new bullmq_1.Queue(name, { connection });
        logger_1.default.info({ type: "queue_initialized", queue: name }, `Queue initialized: ${name}`);
    }
    return queues[name];
}
async function enqueue(name, data, options) {
    if (!connection) {
        logger_1.default.warn({ queue: name }, "Redis not available — skipping job enqueue");
        return null;
    }
    const queue = getQueue(name);
    if (!queue)
        return null;
    const config = queueConfigs[name];
    const jobOptions = {
        attempts: config.retries + 1,
        backoff: {
            type: config.backoff.type,
            delay: config.backoff.delay,
        },
        removeOnComplete: { count: 1000 },
        removeOnFail: { count: 5000 },
        ...options,
    };
    const job = await queue.add(name, data, jobOptions);
    logger_1.default.info({
        type: "job_enqueued",
        queue: name,
        jobId: job.id,
    }, `Job enqueued: ${name}`);
    return job.id;
}
async function getQueueMetrics() {
    const metrics = {};
    for (const [name, queue] of Object.entries(queues)) {
        if (!queue)
            continue;
        const [waiting, active, delayed, failed, completed] = await Promise.all([
            queue.getWaitingCount(),
            queue.getActiveCount(),
            queue.getDelayedCount(),
            queue.getFailedCount(),
            queue.getCompletedCount(),
        ]);
        metrics[name] = {
            waiting,
            active,
            delayed,
            failed,
            completed,
        };
    }
    return metrics;
}
async function closeAllQueues() {
    const closePromises = [];
    for (const queue of Object.values(queues)) {
        if (queue) {
            closePromises.push(queue.close());
        }
    }
    await Promise.all(closePromises);
    logger_1.default.info({ type: "all_queues_closed" }, "All queues closed");
}
