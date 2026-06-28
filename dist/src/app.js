"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const cookie_parser_1 = __importDefault(require("cookie-parser"));
const index_1 = __importDefault(require("@v1/index"));
const docs_1 = require("../docs");
const swagger_ui_express_1 = __importDefault(require("swagger-ui-express"));
const error_middleware_1 = require("@shared/middleware/error.middleware");
const events_1 = require("./events");
const request_logger_1 = require("@lib/request-logger");
const tracing_1 = require("@lib/tracing");
const sentry_1 = require("@lib/sentry");
const security_middleware_1 = require("@shared/middleware/security.middleware");
const cors_middleware_1 = require("@shared/middleware/cors.middleware");
const sanitize_middleware_1 = require("@shared/middleware/sanitize.middleware");
const csrf_middleware_1 = require("@shared/middleware/csrf.middleware");
const version_middleware_1 = require("@shared/middleware/version.middleware");
const logger_1 = __importDefault(require("@lib/logger"));
const prisma_1 = require("@lib/prisma");
const redis_1 = require("@lib/redis");
const db_telemetry_1 = require("@lib/db-telemetry");
const queue_1 = require("@lib/queue");
const rate_limit_middleware_1 = require("@shared/middleware/rate-limit.middleware");
const app = (0, express_1.default)();
// ── Track startup time (set by index.ts) ──────────────────
const STARTUP_TIME = globalThis.__STARTUP_TIME__ || Date.now();
// ── Global Middleware ──────────────────────────────────────
app.use(security_middleware_1.securityHeaders);
app.use(cors_middleware_1.corsMiddleware);
app.use(version_middleware_1.versionMiddleware);
app.use((0, cookie_parser_1.default)()); // Parse cookies (required for CSRF + refresh token cookies)
app.use(express_1.default.json({ limit: "1mb" }));
// ── Input Sanitization ────────────────────────────────────
app.use(sanitize_middleware_1.sanitizeBody);
// ── CSRF Protection (after cookie parser, before routes) ──
app.use(csrf_middleware_1.csrfProtection);
// ── Request Tracing & Logging ──────────────────────────────
app.use(tracing_1.requestTracing);
app.use(request_logger_1.requestLogger);
// ── Health Check ───────────────────────────────────────────
app.get("/health", async (_req, res) => {
    const health = {
        status: "ok",
        database: "disconnected",
        redis: "disconnected",
        timestamp: new Date().toISOString(),
    };
    try {
        await prisma_1.prisma.$queryRaw `SELECT 1`;
        health.database = "connected";
    }
    catch (err) {
        health.status = "degraded";
        logger_1.default.error({ err }, "Health check - database connection failed");
    }
    try {
        const redisProvider = (0, redis_1.getRedisProvider)();
        if (redisProvider) {
            const alive = await redisProvider.ping();
            health.redis = alive ? "connected" : "disconnected";
            if (!alive)
                health.status = "degraded";
        }
        else {
            health.redis = "disabled";
        }
    }
    catch (err) {
        health.redis = "disconnected";
        health.status = "degraded";
        logger_1.default.error({ err }, "Health check - Redis connection failed");
    }
    res.status(health.status === "ok" ? 200 : 503).json(health);
});
// ── Operational Metrics ────────────────────────────────────
app.get("/metrics", async (_req, res) => {
    const uptimeSeconds = Math.floor((Date.now() - STARTUP_TIME) / 1000);
    const memoryUsage = process.memoryUsage();
    const [poolStats, queueMetrics] = await Promise.allSettled([
        (0, db_telemetry_1.getCurrentPoolStats)(),
        (0, queue_1.getQueueMetrics)(),
    ]);
    res.status(200).json({
        success: true,
        uptime: {
            seconds: uptimeSeconds,
            formatted: `${Math.floor(uptimeSeconds / 3600)}h ${Math.floor((uptimeSeconds % 3600) / 60)}m ${uptimeSeconds % 60}s`,
            startedAt: new Date(STARTUP_TIME).toISOString(),
        },
        memory: {
            heapUsedMB: Math.round(memoryUsage.heapUsed / 1024 / 1024),
            heapTotalMB: Math.round(memoryUsage.heapTotal / 1024 / 1024),
            rssMB: Math.round(memoryUsage.rss / 1024 / 1024),
            externalMB: Math.round(memoryUsage.external / 1024 / 1024),
        },
        database: poolStats.status === "fulfilled" ? poolStats.value : null,
        queues: queueMetrics.status === "fulfilled" ? queueMetrics.value : {},
        nodeVersion: process.version,
        pid: process.pid,
        timestamp: new Date().toISOString(),
    });
});
// ── Deployment Version ─────────────────────────────────────
app.get("/version", (_req, res) => {
    res.status(200).json({
        success: true,
        ...version_middleware_1.deploymentMetadata,
        uptimeSeconds: Math.floor((Date.now() - STARTUP_TIME) / 1000),
        timestamp: new Date().toISOString(),
    });
});
// ── Root ───────────────────────────────────────────────────
app.get("/", (_req, res) => {
    res.status(200).json({
        success: true,
        message: "Connected to server",
        version: version_middleware_1.deploymentMetadata.version,
        timestamp: new Date().toISOString(),
    });
});
// ── API Docs (Swagger - internal only) ─────────────────────
if (process.env.NODE_ENV !== "production") {
    app.use("/api-docs", swagger_ui_express_1.default.serve, swagger_ui_express_1.default.setup(docs_1.spec));
    logger_1.default.info({ type: "swagger_enabled" }, "Swagger docs enabled at /api-docs");
}
// ── Rate Limiting ───────────────────────────────────────────
app.use("/api/v1/public", rate_limit_middleware_1.apiRateLimiter);
app.use("/api/v1/system/auth", rate_limit_middleware_1.authRateLimiter);
app.use("/api/v1/system/billing/webhook", rate_limit_middleware_1.webhookRateLimiter);
app.use("/api/v1/public/blog", rate_limit_middleware_1.commentRateLimiter);
app.use("/api/v1/public/blog/org/:orgId/newsletter", rate_limit_middleware_1.newsletterRateLimiter);
// ── API Routes ─────────────────────────────────────────────
app.use("/api/v1", index_1.default);
// ── Error Middleware ───────────────────────────────────────
app.use(error_middleware_1.errorMiddleware);
// ── Initialize Event System ────────────────────────────────
(0, events_1.initEventSystem)();
// ── Initialize Sentry ──────────────────────────────────────
(0, sentry_1.initSentry)();
// ── Initialize DB Telemetry ────────────────────────────────
(0, db_telemetry_1.setupDbTelemetry)();
logger_1.default.info({ type: "app_initialized" }, "Application initialized");
exports.default = app;
