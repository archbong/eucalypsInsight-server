import { Worker } from "bullmq";
import { getRedisConnection } from "@lib/redis";
import { prisma } from "@lib/prisma";
import fs from "fs";
import path from "path";
import { failedAnalyticsQueue } from "./analytics.queue";
import logger from "@lib/logger";

const connection = getRedisConnection();

const EXPORTS_ROOT = path.resolve(process.cwd(), "exports");

/**
 * Ensures the directory for a given organization and job exists.
 */
const ensureDir = (organizationId: string, jobId: string): string => {
  const dir = path.join(EXPORTS_ROOT, organizationId, jobId);
  fs.mkdirSync(dir, { recursive: true });
  return dir;
};

/**
 * Converts an array of objects to CSV string.
 */
const toCsv = (rows: Record<string, any>[]): string => {
  if (rows.length === 0) return "";

  const headers = Array.from(new Set(rows.flatMap((row) => Object.keys(row))));

  const escape = (val: any): string => {
    if (val === null || val === undefined) return "";
    const str = String(val);
    if (str.includes(",") || str.includes('"') || str.includes("\n")) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const lines = [headers.join(",")];
  for (const row of rows) {
    lines.push(headers.map((h) => escape(row[h])).join(","));
  }

  return lines.join("\n");
};

export const analyticsWorker = connection
  ? new Worker(
      "analytics-exports",
      async (job) => {
        const { jobId } = job.data;

        logger.info(
          { type: "queue_job_start", jobId, queue: "analytics-exports" },
          `Analytics export job ${jobId} started`,
        );

        // ── 1. Mark as processing ──────────────────────────────────────────
        await prisma.exportJob.update({
          where: { id: jobId },
          data: { status: "processing" },
        });

        try {
          const exportJob = await prisma.exportJob.findUnique({
            where: { id: jobId },
          });

          if (!exportJob) {
            throw new Error(`Export job ${jobId} not found`);
          }

          const { organizationId, type, filters } = exportJob;

          logger.info(
            {
              type: "analytics_export_processing",
              jobId,
              exportType: type,
              organizationId,
            },
            `Processing ${type} export for org ${organizationId}`,
          );

          // ── 2. Idempotency: check if file already exists ─────────────────
          const existingFilePath = path.join(
            EXPORTS_ROOT,
            organizationId,
            jobId,
            `${jobId}.csv`,
          );
          if (fs.existsSync(existingFilePath)) {
            logger.info(
              { type: "analytics_export_skipped", jobId },
              `File already exists, skipping`,
            );
            await prisma.exportJob.update({
              where: { id: jobId },
              data: {
                status: "completed",
                fileUrl: `/exports/${organizationId}/${jobId}/${jobId}.csv`,
                completedAt: new Date(),
              },
            });
            return;
          }

          // ── 3. Map type to a Prisma model name ───────────────────────────
          const entityMap: Record<string, string> = {
            sales: "sale",
            products: "product",
            customers: "customer",
            inventory: "inventory",
            invoices: "saleInvoice",
            deliveries: "delivery",
            orders: "sale",
          };

          const entity = entityMap[type] || type;

          // ── 4. Build query filters ───────────────────────────────────────
          const where: Record<string, any> = { organizationId };

          if (filters && typeof filters === "object") {
            const parsedFilters =
              typeof filters === "string" ? JSON.parse(filters) : filters;

            if (parsedFilters.status) where.status = parsedFilters.status;
            if (parsedFilters.from || parsedFilters.to) {
              where.createdAt = {};
              if (parsedFilters.from)
                where.createdAt.gte = new Date(parsedFilters.from);
              if (parsedFilters.to)
                where.createdAt.lte = new Date(parsedFilters.to);
            }
            if (parsedFilters.paymentStatus)
              where.paymentStatus = parsedFilters.paymentStatus;
            if (parsedFilters.customerId)
              where.customerId = parsedFilters.customerId;
          }

          logger.info(
            { type: "analytics_export_query", jobId, entity, filters: where },
            `Querying ${entity} with filters`,
          );

          // ── 5. Fetch data ────────────────────────────────────────────────
          let data: Record<string, any>[];

          try {
            const modelDelegate = (prisma as any)[entity];
            if (
              !modelDelegate ||
              typeof modelDelegate.findMany !== "function"
            ) {
              throw new Error(`Unsupported entity type: ${entity}`);
            }

            data = await modelDelegate.findMany({
              where,
              take: 10_000,
            });
          } catch (err: any) {
            throw new Error(
              `Failed to query entity "${entity}": ${err.message}`,
            );
          }

          logger.info(
            {
              type: "analytics_export_fetched",
              jobId,
              recordCount: data.length,
            },
            `Fetched ${data.length} records`,
          );

          // ── 6. Generate CSV ──────────────────────────────────────────────
          const csvContent = toCsv(data);

          // ── 7. Write to local storage ────────────────────────────────────
          const dir = ensureDir(organizationId, jobId);
          const filePath = path.join(dir, `${jobId}.csv`);
          fs.writeFileSync(filePath, csvContent, "utf-8");

          const fileUrl = `/exports/${organizationId}/${jobId}/${jobId}.csv`;

          logger.info(
            { type: "analytics_export_written", jobId, filePath },
            `CSV written to ${filePath}`,
          );

          // ── 8. Mark as completed ─────────────────────────────────────────
          await prisma.exportJob.update({
            where: { id: jobId },
            data: {
              status: "completed",
              fileUrl,
              completedAt: new Date(),
            },
          });

          logger.info(
            {
              type: "queue_job_complete",
              jobId,
              queue: "analytics-exports",
            },
            `Analytics export job ${jobId} completed`,
          );
        } catch (error: any) {
          logger.error(
            {
              type: "queue_job_failed",
              jobId,
              queue: "analytics-exports",
              err: error,
            },
            `Analytics export job ${jobId} failed: ${error.message}`,
          );

          await prisma.exportJob.update({
            where: { id: jobId },
            data: {
              status: "failed",
              error: error.message,
            },
          });

          throw error;
        }
      },
      { connection },
    )
  : null;

if (analyticsWorker) {
  analyticsWorker.on("failed", async (job, err) => {
    if (!job) return;

    const { jobId } = job.data || {};

    logger.error(
      {
        type: "queue_job_failed",
        jobId: job.id,
        queue: "analytics-exports",
        attemptsMade: job.attemptsMade,
        err: err,
      },
      `Analytics export job ${job.id} failed after ${job.attemptsMade} attempts`,
    );

    // Move to Dead Letter Queue if all retries exhausted
    if (job.attemptsMade >= (job.opts.attempts || 5)) {
      try {
        if (failedAnalyticsQueue) {
          await failedAnalyticsQueue.add(
            job.name || "analytics-export-failed",
            {
              originalJobId: job.id,
              originalQueue: "analytics-exports",
              data: job.data,
              error: err.message,
              failedAt: new Date().toISOString(),
            },
            { attempts: 1 },
          );
          logger.info(
            {
              type: "dlq_move",
              jobId: job.id,
              queue: "failed-analytics-exports",
            },
            `Analytics job ${job.id} moved to DLQ`,
          );
        }
      } catch (dlqError: any) {
        logger.error(
          { err: dlqError, jobId: job.id },
          "Failed to move analytics job to DLQ",
        );
      }
    }
  });

  analyticsWorker.on("completed", (job) => {
    if (!job) return;
    logger.info(
      {
        type: "queue_job_completed",
        jobId: job.id,
        queue: "analytics-exports",
      },
      `Analytics export job ${job.id} completed`,
    );
  });

  logger.info(
    { type: "worker_initialized", queue: "analytics-exports" },
    "Analytics export worker initialized",
  );
} else {
  logger.warn("Redis unavailable — analytics export worker disabled");
}
