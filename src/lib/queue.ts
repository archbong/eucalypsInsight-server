import { Queue, JobsOptions } from "bullmq";
import { getRedisConnection } from "./redis";
import logger from "./logger";

export type JobName =
  | "send-email"
  | "dispatch-notification"
  | "generate-export"
  | "process-import"
  | "deliver-webhook"
  | "aggregate-analytics";

export interface JobData {
  "send-email": { to: string; subject: string; html: string };
  "dispatch-notification": { notificationId: string; channels: string[] };
  "generate-export": {
    exportJobId: string;
    type: string;
    format: string;
    filters: unknown;
  };
  "process-import": { importJobId: string; fileKey: string; type: string };
  "deliver-webhook": {
    webhookId: string;
    url: string;
    payload: unknown;
    retries: number;
  };
  "aggregate-analytics": { organizationId: string; period: string };
}

const connection = getRedisConnection();

// Queue definitions with retry policies
const queueConfigs: Record<
  JobName,
  { retries: number; backoff: { type: string; delay: number } }
> = {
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

const queues: Partial<Record<JobName, Queue>> = {};

export function getQueue(name: JobName): Queue | null {
  if (!connection) {
    logger.warn({ queue: name }, "Redis not available — cannot create queue");
    return null;
  }

  if (!queues[name]) {
    queues[name] = new Queue(name, { connection });
    logger.info(
      { type: "queue_initialized", queue: name },
      `Queue initialized: ${name}`,
    );
  }
  return queues[name]!;
}

export async function enqueue<T extends JobName>(
  name: T,
  data: JobData[T],
  options?: Partial<JobsOptions>,
): Promise<string | null> {
  if (!connection) {
    logger.warn({ queue: name }, "Redis not available — skipping job enqueue");
    return null;
  }

  const queue = getQueue(name);
  if (!queue) return null;

  const config = queueConfigs[name];

  const jobOptions: JobsOptions = {
    attempts: config.retries + 1,
    backoff: {
      type: config.backoff.type as "exponential" | "fixed",
      delay: config.backoff.delay,
    },
    removeOnComplete: { count: 1000 },
    removeOnFail: { count: 5000 },
    ...options,
  };

  const job = await queue.add(name, data, jobOptions);

  logger.info(
    {
      type: "job_enqueued",
      queue: name,
      jobId: job.id,
    },
    `Job enqueued: ${name}`,
  );

  return job.id!;
}

export async function getQueueMetrics(): Promise<Record<string, unknown>> {
  const metrics: Record<string, unknown> = {};

  for (const [name, queue] of Object.entries(queues)) {
    if (!queue) continue;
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

export async function closeAllQueues(): Promise<void> {
  const closePromises: Promise<void>[] = [];
  for (const queue of Object.values(queues)) {
    if (queue) {
      closePromises.push(queue.close());
    }
  }
  await Promise.all(closePromises);
  logger.info({ type: "all_queues_closed" }, "All queues closed");
}
