import express from "express";
import cookieParser from "cookie-parser";
import v1Router from "@v1/index";

import { spec } from "../docs";
import swaggerUi from "swagger-ui-express";
import { errorMiddleware } from "@shared/middleware/error.middleware";
import { initEventSystem } from "./events";
import { requestLogger } from "@lib/request-logger";
import { requestTracing } from "@lib/tracing";
import { initSentry } from "@lib/sentry";
import { securityHeaders } from "@shared/middleware/security.middleware";
import { corsMiddleware } from "@shared/middleware/cors.middleware";
import { sanitizeBody } from "@shared/middleware/sanitize.middleware";
import { csrfProtection } from "@shared/middleware/csrf.middleware";
import { generateCsrfToken } from "@shared/utils/csrf.util";
import { cookieConfig } from "@shared/config/cookie.config";
import {
  versionMiddleware,
  deploymentMetadata,
} from "@shared/middleware/version.middleware";
import logger from "@lib/logger";
import { prisma } from "@lib/prisma";
import { getRedisProvider } from "@lib/redis";
import { setupDbTelemetry, getCurrentPoolStats } from "@lib/db-telemetry";
import { getQueueMetrics } from "@lib/queue";
import {
  authRateLimiter,
  commentRateLimiter,
  newsletterRateLimiter,
  apiRateLimiter,
  webhookRateLimiter,
} from "@shared/middleware/rate-limit.middleware";

const app = express();

// ── Track startup time (set by index.ts) ──────────────────
const STARTUP_TIME: number = (globalThis as any).__STARTUP_TIME__ || Date.now();

// ── Global Middleware ──────────────────────────────────────
app.use(securityHeaders);
app.use(corsMiddleware);
app.use(versionMiddleware);
app.use(cookieParser()); // Parse cookies (required for CSRF + refresh token cookies)

app.use(express.json({ limit: "1mb" }));

// ── Input Sanitization ────────────────────────────────────
app.use(sanitizeBody);

// ── CSRF Protection (after cookie parser, before routes) ──
// app.use(csrfProtection);

// ── Request Tracing & Logging ──────────────────────────────
app.use(requestTracing);
app.use(requestLogger);

// ── Health Check ───────────────────────────────────────────
app.get("/health", async (_req, res) => {
  const health: Record<string, string> = {
    status: "ok",
    database: "disconnected",
    redis: "disconnected",
    timestamp: new Date().toISOString(),
  };

  try {
    await prisma.$queryRaw`SELECT 1`;
    health.database = "connected";
  } catch (err: any) {
    health.status = "degraded";
    logger.error({ err }, "Health check - database connection failed");
  }

  try {
    const redisProvider = getRedisProvider();
    if (redisProvider) {
      const alive = await redisProvider.ping();
      health.redis = alive ? "connected" : "disconnected";
      if (!alive) health.status = "degraded";
    } else {
      health.redis = "disabled";
    }
  } catch (err: any) {
    health.redis = "disconnected";
    health.status = "degraded";
    logger.error({ err }, "Health check - Redis connection failed");
  }

  res.status(health.status === "ok" ? 200 : 503).json(health);
});

// ── CSRF Token Bootstrap ────────────────────────────────
// Returns a CSRF token for SPA clients on different origins.
// The cookie set here is readable by JS (httpOnly: false).
// On cross-port dev (localhost:5173 → localhost:3000),
// the client reads the token from the response body and
// stores it in memory.
app.get("/api/v1/csrf-token", async (_req, res) => {
  const csrfToken = generateCsrfToken();
  console.log("CSRF TOKEN", csrfToken);
  res.cookie(cookieConfig.csrfToken.name, csrfToken, {
    httpOnly: false,
    secure: cookieConfig.csrfToken.secure,
    sameSite: cookieConfig.csrfToken.sameSite,
    path: cookieConfig.csrfToken.path,
    maxAge: cookieConfig.csrfToken.maxAge,
  });
  res.status(200).json({ success: true, data: { csrfToken } });
});

// ── Operational Metrics ────────────────────────────────────
app.get("/metrics", async (_req, res) => {
  const uptimeSeconds = Math.floor((Date.now() - STARTUP_TIME) / 1000);
  const memoryUsage = process.memoryUsage();
  const [poolStats, queueMetrics] = await Promise.allSettled([
    getCurrentPoolStats(),
    getQueueMetrics(),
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
    ...deploymentMetadata,
    uptimeSeconds: Math.floor((Date.now() - STARTUP_TIME) / 1000),
    timestamp: new Date().toISOString(),
  });
});

// ── Root ───────────────────────────────────────────────────
app.get("/", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Connected to server",
    version: deploymentMetadata.version,
    timestamp: new Date().toISOString(),
  });
});

// ── API Docs (Swagger - internal only) ─────────────────────
if (process.env.NODE_ENV !== "production") {
  app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(spec));
  logger.info({ type: "swagger_enabled" }, "Swagger docs enabled at /api-docs");
}

// ── Rate Limiting ───────────────────────────────────────────
app.use("/api/v1/public", apiRateLimiter);
app.use("/api/v1/system/auth", authRateLimiter);
app.use("/api/v1/system/billing/webhook", webhookRateLimiter);
app.use("/api/v1/public/blog", commentRateLimiter);
app.use("/api/v1/public/blog/org/:orgId/newsletter", newsletterRateLimiter);

// ── API Routes ─────────────────────────────────────────────
app.use("/api/v1", v1Router);

// ── Error Middleware ───────────────────────────────────────
app.use(errorMiddleware);

// ── Initialize Event System ────────────────────────────────
initEventSystem();

// ── Initialize Sentry ──────────────────────────────────────
initSentry();

// ── Initialize DB Telemetry ────────────────────────────────
setupDbTelemetry();

logger.info({ type: "app_initialized" }, "Application initialized");

export default app;
