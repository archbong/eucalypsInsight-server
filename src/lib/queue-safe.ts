import { Queue, JobsOptions } from "bullmq";
import logger from "./logger";

/**
 * Safely add a job to a queue that may be null (Redis unavailable / disabled).
 * Returns whether the job was actually queued.
 */
export async function safeQueueAdd<T>(
  queue: Queue | null,
  jobName: string,
  data: T,
  options?: Partial<JobsOptions>,
): Promise<{ queued: boolean; skipped: boolean; jobId?: string }> {
  if (!queue) {
    logger.warn(
      {
        type: "queue_skipped",
        queue: jobName,
        reason: "queue_unavailable",
      },
      `Queue "${jobName}" unavailable — skipping async job`,
    );
    return { queued: false, skipped: true };
  }

  try {
    const job = await queue.add(jobName, data, options as JobsOptions);

    logger.info(
      {
        type: "job_enqueued",
        queue: jobName,
        jobId: job.id,
      },
      `Job enqueued: ${jobName}`,
    );

    return { queued: true, skipped: false, jobId: job.id };
  } catch (err: any) {
    logger.error(
      {
        type: "queue_add_failed",
        queue: jobName,
        err,
      },
      `Failed to add job to queue "${jobName}"`,
    );
    return { queued: false, skipped: true };
  }
}

/**
 * Check whether a queue is available for use.
 */
export function isQueueAvailable(queue: Queue | null): queue is Queue {
  return queue !== null;
}
