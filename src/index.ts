import "dotenv/config";
import app from "./app";
import logger from "@lib/logger";
import { validateEnv } from "@shared/config/env.config";
import { setupGracefulShutdown } from "@shared/config/shutdown";
import { URL } from "url";

// Start background workers (side-effect imports)
import "src/modules/analytics/queue/analytics.worker";
import "src/modules/imports/queue/import.worker";

// Validate environment before starting the server
validateEnv();

// ── Environment Fingerprint (masked) ──────────────────────
function maskDbHost(dbUrl: string | undefined): string {
  if (!dbUrl) return "not set";
  try {
    const u = new URL(dbUrl);
    return `${u.protocol}//***@${u.hostname}:${u.port || "5432"}${u.pathname}`;
  } catch {
    return "invalid_url";
  }
}

function logEnvFingerprint() {
  const fingerprint = {
    NODE_ENV: process.env.NODE_ENV || "not set",
    PORT: process.env.PORT || "3000 (default)",
    DATABASE_HOST: maskDbHost(process.env.DATABASE_URL),
    REDIS_HOST: process.env.REDIS_HOST || "localhost (default)",
    FLW_KEYS_PRESENT: {
      PUBLIC_KEY: Boolean(process.env.FLW_PUBLIC_KEY),
      SECRET_KEY: Boolean(process.env.FLW_SECRET_KEY),
      ENCRYPTION_KEY: Boolean(process.env.FLW_ENCRYPTION_KEY),
      WEBHOOK_SECRET: Boolean(process.env.FLW_WEBHOOK_SECRET),
    },
    CORS_ORIGINS: process.env.CORS_ORIGINS || "http://localhost:5173 (default)",
    SENTRY_CONFIGURED: Boolean(process.env.SENTRY_DSN),
    STORAGE_TYPE: process.env.STORAGE_TYPE || "local (default)",
    LOG_LEVEL: process.env.LOG_LEVEL || "info (default)",
    NODE_VERSION: process.version,
    PLATFORM: process.platform,
  };

  logger.info(
    { type: "env_fingerprint", fingerprint },
    "Environment fingerprint at startup",
  );
}

logEnvFingerprint();

// ── Startup ───────────────────────────────────────────────
const startupTime = Date.now();
(globalThis as any).__STARTUP_TIME__ = startupTime;

const PORT = process.env.PORT || 3000;

const server = app.listen(PORT, () => {
  logger.info(
    {
      type: "server_start",
      port: PORT,
      startupMs: Date.now() - startupTime,
      pid: process.pid,
    },
    `Server online at http://localhost:${PORT}`,
  );
});

setupGracefulShutdown(server);

// ── Node.js Warning Handler ───────────────────────────────
process.on("warning", (warning) => {
  logger.warn(
    {
      type: "node_warning",
      name: warning.name,
      message: warning.message,
      stack: warning.stack,
    },
    `Node.js warning: ${warning.message}`,
  );
});
