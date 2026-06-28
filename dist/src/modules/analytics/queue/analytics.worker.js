"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.analyticsWorker = void 0;
const bullmq_1 = require("bullmq");
const redis_1 = require("@lib/redis");
const prisma_1 = require("@lib/prisma");
const fs_1 = __importDefault(require("fs"));
const path_1 = __importDefault(require("path"));
const analytics_queue_1 = require("./analytics.queue");
const logger_1 = __importDefault(require("@lib/logger"));
const connection = (0, redis_1.getRedisConnection)();
const EXPORTS_ROOT = path_1.default.resolve(process.cwd(), "exports");
/**
 * Ensures the directory for a given organization and job exists.
 */
const ensureDir = (organizationId, jobId) => {
    const dir = path_1.default.join(EXPORTS_ROOT, organizationId, jobId);
    fs_1.default.mkdirSync(dir, { recursive: true });
    return dir;
};
/**
 * Converts an array of objects to CSV string.
 */
const toCsv = (rows) => {
    if (rows.length === 0)
        return "";
    const headers = Array.from(new Set(rows.flatMap((row) => Object.keys(row))));
    const escape = (val) => {
        if (val === null || val === undefined)
            return "";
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
exports.analyticsWorker = connection
    ? new bullmq_1.Worker("analytics-exports", async (job) => {
        const { jobId } = job.data;
        logger_1.default.info({ type: "queue_job_start", jobId, queue: "analytics-exports" }, `Analytics export job ${jobId} started`);
        // ── 1. Mark as processing ──────────────────────────────────────────
        await prisma_1.prisma.exportJob.update({
            where: { id: jobId },
            data: { status: "processing" },
        });
        try {
            const exportJob = await prisma_1.prisma.exportJob.findUnique({
                where: { id: jobId },
            });
            if (!exportJob) {
                throw new Error(`Export job ${jobId} not found`);
            }
            const { organizationId, type, filters } = exportJob;
            logger_1.default.info({
                type: "analytics_export_processing",
                jobId,
                exportType: type,
                organizationId,
            }, `Processing ${type} export for org ${organizationId}`);
            // ── 2. Idempotency: check if file already exists ─────────────────
            const existingFilePath = path_1.default.join(EXPORTS_ROOT, organizationId, jobId, `${jobId}.csv`);
            if (fs_1.default.existsSync(existingFilePath)) {
                logger_1.default.info({ type: "analytics_export_skipped", jobId }, `File already exists, skipping`);
                await prisma_1.prisma.exportJob.update({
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
            const entityMap = {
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
            const where = { organizationId };
            if (filters && typeof filters === "object") {
                const parsedFilters = typeof filters === "string" ? JSON.parse(filters) : filters;
                if (parsedFilters.status)
                    where.status = parsedFilters.status;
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
            logger_1.default.info({ type: "analytics_export_query", jobId, entity, filters: where }, `Querying ${entity} with filters`);
            // ── 5. Fetch data ────────────────────────────────────────────────
            let data;
            try {
                const modelDelegate = prisma_1.prisma[entity];
                if (!modelDelegate ||
                    typeof modelDelegate.findMany !== "function") {
                    throw new Error(`Unsupported entity type: ${entity}`);
                }
                data = await modelDelegate.findMany({
                    where,
                    take: 10000,
                });
            }
            catch (err) {
                throw new Error(`Failed to query entity "${entity}": ${err.message}`);
            }
            logger_1.default.info({
                type: "analytics_export_fetched",
                jobId,
                recordCount: data.length,
            }, `Fetched ${data.length} records`);
            // ── 6. Generate CSV ──────────────────────────────────────────────
            const csvContent = toCsv(data);
            // ── 7. Write to local storage ────────────────────────────────────
            const dir = ensureDir(organizationId, jobId);
            const filePath = path_1.default.join(dir, `${jobId}.csv`);
            fs_1.default.writeFileSync(filePath, csvContent, "utf-8");
            const fileUrl = `/exports/${organizationId}/${jobId}/${jobId}.csv`;
            logger_1.default.info({ type: "analytics_export_written", jobId, filePath }, `CSV written to ${filePath}`);
            // ── 8. Mark as completed ─────────────────────────────────────────
            await prisma_1.prisma.exportJob.update({
                where: { id: jobId },
                data: {
                    status: "completed",
                    fileUrl,
                    completedAt: new Date(),
                },
            });
            logger_1.default.info({
                type: "queue_job_complete",
                jobId,
                queue: "analytics-exports",
            }, `Analytics export job ${jobId} completed`);
        }
        catch (error) {
            logger_1.default.error({
                type: "queue_job_failed",
                jobId,
                queue: "analytics-exports",
                err: error,
            }, `Analytics export job ${jobId} failed: ${error.message}`);
            await prisma_1.prisma.exportJob.update({
                where: { id: jobId },
                data: {
                    status: "failed",
                    error: error.message,
                },
            });
            throw error;
        }
    }, { connection })
    : null;
if (exports.analyticsWorker) {
    exports.analyticsWorker.on("failed", async (job, err) => {
        if (!job)
            return;
        const { jobId } = job.data || {};
        logger_1.default.error({
            type: "queue_job_failed",
            jobId: job.id,
            queue: "analytics-exports",
            attemptsMade: job.attemptsMade,
            err: err,
        }, `Analytics export job ${job.id} failed after ${job.attemptsMade} attempts`);
        // Move to Dead Letter Queue if all retries exhausted
        if (job.attemptsMade >= (job.opts.attempts || 5)) {
            try {
                if (analytics_queue_1.failedAnalyticsQueue) {
                    await analytics_queue_1.failedAnalyticsQueue.add(job.name || "analytics-export-failed", {
                        originalJobId: job.id,
                        originalQueue: "analytics-exports",
                        data: job.data,
                        error: err.message,
                        failedAt: new Date().toISOString(),
                    }, { attempts: 1 });
                    logger_1.default.info({
                        type: "dlq_move",
                        jobId: job.id,
                        queue: "failed-analytics-exports",
                    }, `Analytics job ${job.id} moved to DLQ`);
                }
            }
            catch (dlqError) {
                logger_1.default.error({ err: dlqError, jobId: job.id }, "Failed to move analytics job to DLQ");
            }
        }
    });
    exports.analyticsWorker.on("completed", (job) => {
        if (!job)
            return;
        logger_1.default.info({
            type: "queue_job_completed",
            jobId: job.id,
            queue: "analytics-exports",
        }, `Analytics export job ${job.id} completed`);
    });
    logger_1.default.info({ type: "worker_initialized", queue: "analytics-exports" }, "Analytics export worker initialized");
}
else {
    logger_1.default.warn("Redis unavailable — analytics export worker disabled");
}
