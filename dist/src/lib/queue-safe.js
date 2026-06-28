"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.safeQueueAdd = safeQueueAdd;
exports.isQueueAvailable = isQueueAvailable;
const logger_1 = __importDefault(require("./logger"));
/**
 * Safely add a job to a queue that may be null (Redis unavailable / disabled).
 * Returns whether the job was actually queued.
 */
async function safeQueueAdd(queue, jobName, data, options) {
    if (!queue) {
        logger_1.default.warn({
            type: "queue_skipped",
            queue: jobName,
            reason: "queue_unavailable",
        }, `Queue "${jobName}" unavailable — skipping async job`);
        return { queued: false, skipped: true };
    }
    try {
        const job = await queue.add(jobName, data, options);
        logger_1.default.info({
            type: "job_enqueued",
            queue: jobName,
            jobId: job.id,
        }, `Job enqueued: ${jobName}`);
        return { queued: true, skipped: false, jobId: job.id };
    }
    catch (err) {
        logger_1.default.error({
            type: "queue_add_failed",
            queue: jobName,
            err,
        }, `Failed to add job to queue "${jobName}"`);
        return { queued: false, skipped: true };
    }
}
/**
 * Check whether a queue is available for use.
 */
function isQueueAvailable(queue) {
    return queue !== null;
}
