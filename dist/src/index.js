"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
require("dotenv/config");
const app_1 = __importDefault(require("./app"));
const logger_1 = __importDefault(require("@lib/logger"));
const env_config_1 = require("@shared/config/env.config");
const shutdown_1 = require("@shared/config/shutdown");
const url_1 = require("url");
// Validate environment before starting the server
(0, env_config_1.validateEnv)();
// ── Environment Fingerprint (masked) ──────────────────────
function maskDbHost(dbUrl) {
    if (!dbUrl)
        return "not set";
    try {
        const u = new url_1.URL(dbUrl);
        return `${u.protocol}//***@${u.hostname}:${u.port || "5432"}${u.pathname}`;
    }
    catch {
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
    logger_1.default.info({ type: "env_fingerprint", fingerprint }, "Environment fingerprint at startup");
}
logEnvFingerprint();
// ── Startup ───────────────────────────────────────────────
const startupTime = Date.now();
globalThis.__STARTUP_TIME__ = startupTime;
const PORT = process.env.PORT || 3000;
const server = app_1.default.listen(PORT, () => {
    logger_1.default.info({
        type: "server_start",
        port: PORT,
        startupMs: Date.now() - startupTime,
        pid: process.pid,
    }, `Server online at http://localhost:${PORT}`);
});
(0, shutdown_1.setupGracefulShutdown)(server);
// ── Node.js Warning Handler ───────────────────────────────
process.on("warning", (warning) => {
    logger_1.default.warn({
        type: "node_warning",
        name: warning.name,
        message: warning.message,
        stack: warning.stack,
    }, `Node.js warning: ${warning.message}`);
});
