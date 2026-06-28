"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.setupGracefulShutdown = setupGracefulShutdown;
const logger_1 = __importDefault(require("@lib/logger"));
const prisma_1 = require("@lib/prisma");
const redis_1 = require("@lib/redis");
const db_telemetry_1 = require("@lib/db-telemetry");
const queue_1 = require("@lib/queue");
const SHUTDOWN_TIMEOUT_MS = 30000; // 30 seconds
function setupGracefulShutdown(server) {
    let shuttingDown = false;
    const shutdown = async (signal) => {
        if (shuttingDown)
            return;
        shuttingDown = true;
        logger_1.default.info({ type: "shutdown", signal }, `Received ${signal}, starting graceful shutdown...`);
        // Set a timeout to force exit
        const forceExit = setTimeout(() => {
            logger_1.default.error({ type: "force_exit" }, "Forced shutdown after timeout");
            process.exit(1);
        }, SHUTDOWN_TIMEOUT_MS);
        try {
            // 1. Stop DB telemetry interval
            (0, db_telemetry_1.stopDbTelemetry)();
            // 2. Stop accepting new connections
            server.close((err) => {
                if (err) {
                    logger_1.default.error({ err }, "Error closing server");
                }
            });
            // 3. Close queue connections
            try {
                await (0, queue_1.closeAllQueues)();
                logger_1.default.info({ type: "queues_closed" }, "BullMQ queues closed");
            }
            catch (err) {
                logger_1.default.warn({ err }, "Error closing queues (may already be closed)");
            }
            // 4. Close database connections
            await prisma_1.prisma.$disconnect();
            logger_1.default.info({ type: "db_disconnected" }, "Database connections closed");
            // 5. Close Redis connections
            try {
                await (0, redis_1.closeRedis)();
                logger_1.default.info({ type: "redis_disconnected" }, "Redis connections closed");
            }
            catch (err) {
                logger_1.default.warn({ err }, "Error closing Redis (may already be closed)");
            }
            clearTimeout(forceExit);
            logger_1.default.info({ type: "shutdown_complete" }, "Graceful shutdown complete");
            process.exit(0);
        }
        catch (err) {
            logger_1.default.error({ err }, "Error during shutdown");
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
        logger_1.default.error({ err, type: "uncaught_exception" }, "Uncaught exception");
        shutdown("uncaughtException");
    });
    process.on("unhandledRejection", (reason) => {
        logger_1.default.error({ err: reason, type: "unhandled_rejection" }, "Unhandled rejection");
        // Don't force shutdown, but log it
    });
}
