import { prisma } from "./prisma";
import logger from "./logger";

let telemetryInterval: ReturnType<typeof setInterval> | null = null;

// Track slow queries and connection pool stats
export function setupDbTelemetry() {
  if (telemetryInterval) {
    logger.warn(
      { type: "db_telemetry_already_running" },
      "DB telemetry interval already running, skipping duplicate setup",
    );
    return;
  }

  logger.info(
    { type: "db_telemetry_started", intervalMs: 60_000 },
    "DB telemetry started (pool stats every 60s)",
  );

  telemetryInterval = setInterval(async () => {
    try {
      const poolStats = await prisma.$queryRaw<
        Array<{ active: number; idle: number; waiting: number }>
      >`
        SELECT count(*) FILTER (WHERE state = 'active') as active,
               count(*) FILTER (WHERE state = 'idle') as idle,
               count(*) FILTER (WHERE wait_event IS NOT NULL) as waiting
        FROM pg_stat_activity WHERE datname = current_database()
      `;
      const stats = poolStats[0];
      logger.info(
        { type: "db_pool_stats", ...stats },
        "DB pool stats",
      );
    } catch (err) {
      // Silently ignore monitoring errors
    }
  }, 60_000); // Every 60 seconds
}

export function stopDbTelemetry() {
  if (telemetryInterval) {
    clearInterval(telemetryInterval);
    telemetryInterval = null;
    logger.info(
      { type: "db_telemetry_stopped" },
      "DB telemetry stopped",
    );
  }
}

// Middleware-style helper to time Prisma queries
export async function withTiming<T>(
  label: string,
  fn: () => Promise<T>,
): Promise<T> {
  const start = Date.now();
  return fn().then((result) => {
    const duration = Date.now() - start;
    if (duration > 500) {
      logger.warn(
        { type: "slow_query", label, durationMs: duration },
        `Slow query: ${label}`,
      );
    }
    return result;
  });
}

// Get current pool stats on demand (for /metrics endpoint)
export async function getCurrentPoolStats(): Promise<{
  active: number;
  idle: number;
  waiting: number;
} | null> {
  try {
    const poolStats = await prisma.$queryRaw<
      Array<{ active: number; idle: number; waiting: number }>
    >`
      SELECT count(*) FILTER (WHERE state = 'active') as active,
             count(*) FILTER (WHERE state = 'idle') as idle,
             count(*) FILTER (WHERE wait_event IS NOT NULL) as waiting
      FROM pg_stat_activity WHERE datname = current_database()
    `;
    return poolStats[0];
  } catch {
    return null;
  }
}
