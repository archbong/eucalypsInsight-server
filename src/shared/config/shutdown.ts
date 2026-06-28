import { Server } from "http";
import logger from "@lib/logger";
import { prisma } from "@lib/prisma";
import { closeRedis } from "@lib/redis";
import { stopDbTelemetry } from "@lib/db-telemetry";
import { closeAllQueues } from "@lib/queue";

const SHUTDOWN_TIMEOUT_MS = 30_000; // 30 seconds

export function setupGracefulShutdown(server: Server) {
  let shuttingDown = false;

  const shutdown = async (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;

    logger.info(
      { type: "shutdown", signal },
      `Received ${signal}, starting graceful shutdown...`,
    );

    // Set a timeout to force exit
    const forceExit = setTimeout(() => {
      logger.error({ type: "force_exit" }, "Forced shutdown after timeout");
      process.exit(1);
    }, SHUTDOWN_TIMEOUT_MS);

    try {
      // 1. Stop DB telemetry interval
      stopDbTelemetry();

      // 2. Stop accepting new connections
      server.close((err) => {
        if (err) {
          logger.error({ err }, "Error closing server");
        }
      });

      // 3. Close queue connections
      try {
        await closeAllQueues();
        logger.info({ type: "queues_closed" }, "BullMQ queues closed");
      } catch (err) {
        logger.warn({ err }, "Error closing queues (may already be closed)");
      }

      // 4. Close database connections
      await prisma.$disconnect();
      logger.info({ type: "db_disconnected" }, "Database connections closed");

      // 5. Close Redis connections
      try {
        await closeRedis();
        logger.info({ type: "redis_disconnected" }, "Redis connections closed");
      } catch (err) {
        logger.warn({ err }, "Error closing Redis (may already be closed)");
      }

      clearTimeout(forceExit);
      logger.info({ type: "shutdown_complete" }, "Graceful shutdown complete");
      process.exit(0);
    } catch (err) {
      logger.error({ err }, "Error during shutdown");
      clearTimeout(forceExit);
      process.exit(1);
    }
  };

  // Listen for shutdown signals
  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGUSR2", () => shutdown("SIGUSR2")); // nodemon restart

  // Handle uncaught errors
  process.on("uncaughtException", (err) => {
    logger.error({ err, type: "uncaught_exception" }, "Uncaught exception");
    shutdown("uncaughtException");
  });

  process.on("unhandledRejection", (reason) => {
    logger.error(
      { err: reason, type: "unhandled_rejection" },
      "Unhandled rejection",
    );
    // Don't force shutdown, but log it
  });
}
