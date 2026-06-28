"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.setupDbTelemetry = setupDbTelemetry;
exports.stopDbTelemetry = stopDbTelemetry;
exports.withTiming = withTiming;
exports.getCurrentPoolStats = getCurrentPoolStats;
const prisma_1 = require("./prisma");
const logger_1 = __importDefault(require("./logger"));
let telemetryInterval = null;
// Track slow queries and connection pool stats
function setupDbTelemetry() {
    if (telemetryInterval) {
        logger_1.default.warn({ type: "db_telemetry_already_running" }, "DB telemetry interval already running, skipping duplicate setup");
        return;
    }
    logger_1.default.info({ type: "db_telemetry_started", intervalMs: 60000 }, "DB telemetry started (pool stats every 60s)");
    telemetryInterval = setInterval(async () => {
        try {
            const poolStats = await prisma_1.prisma.$queryRaw `
        SELECT count(*) FILTER (WHERE state = 'active') as active,
               count(*) FILTER (WHERE state = 'idle') as idle,
               count(*) FILTER (WHERE wait_event IS NOT NULL) as waiting
        FROM pg_stat_activity WHERE datname = current_database()
      `;
            const stats = poolStats[0];
            logger_1.default.info({ type: "db_pool_stats", ...stats }, "DB pool stats");
        }
        catch (err) {
            // Silently ignore monitoring errors
        }
    }, 60000); // Every 60 seconds
}
function stopDbTelemetry() {
    if (telemetryInterval) {
        clearInterval(telemetryInterval);
        telemetryInterval = null;
        logger_1.default.info({ type: "db_telemetry_stopped" }, "DB telemetry stopped");
    }
}
// Middleware-style helper to time Prisma queries
async function withTiming(label, fn) {
    const start = Date.now();
    return fn().then((result) => {
        const duration = Date.now() - start;
        if (duration > 500) {
            logger_1.default.warn({ type: "slow_query", label, durationMs: duration }, `Slow query: ${label}`);
        }
        return result;
    });
}
// Get current pool stats on demand (for /metrics endpoint)
async function getCurrentPoolStats() {
    try {
        const poolStats = await prisma_1.prisma.$queryRaw `
      SELECT count(*) FILTER (WHERE state = 'active') as active,
             count(*) FILTER (WHERE state = 'idle') as idle,
             count(*) FILTER (WHERE wait_event IS NOT NULL) as waiting
      FROM pg_stat_activity WHERE datname = current_database()
    `;
        return poolStats[0];
    }
    catch {
        return null;
    }
}
