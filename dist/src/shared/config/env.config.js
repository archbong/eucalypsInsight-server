"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.EXACT_OPTIONAL_PROPERTY_TYPES = exactOptionalString;
exports.validateEnv = validateEnv;
exports.getEnv = getEnv;
const zod_1 = require("zod");
const logger_1 = __importDefault(require("@lib/logger"));
const envSchema = zod_1.z.object({
    NODE_ENV: zod_1.z
        .enum(["development", "production", "test"])
        .default("development"),
    PORT: zod_1.z.coerce.number().int().positive().default(3000),
    // Database
    DATABASE_URL: zod_1.z.url().min(1),
    // JWT
    JWT_ACCESS_SECRET: zod_1.z.string().min(32),
    JWT_REFRESH_SECRET: zod_1.z.string().min(32),
    ACCESS_TOKEN_EXPIRES_IN: zod_1.z.string().default("15m"),
    REFRESH_TOKEN_EXPIRES_IN: zod_1.z.string().default("7d"),
    BCRYPT_ROUNDS: zod_1.z.coerce.number().int().min(10).default(12),
    // Redis
    REDIS_HOST: zod_1.z.string().default("localhost"),
    REDIS_PORT: zod_1.z.coerce.number().int().positive().default(6379),
    REDIS_PROVIDER: zod_1.z.enum(["local", "upstash"]).default("local"),
    DISABLE_REDIS: zod_1.z.coerce.boolean().default(false),
    UPSTASH_REDIS_REST_URL: zod_1.z.url().optional(),
    UPSTASH_REDIS_REST_TOKEN: zod_1.z.string().optional(),
    REDIS_PASSWORD: zod_1.z.string().optional(),
    // Flutterwave
    FLW_PUBLIC_KEY: zod_1.z.string().min(1),
    FLW_SECRET_KEY: zod_1.z.string().min(1),
    FLW_ENCRYPTION_KEY: zod_1.z.string().optional(),
    FLW_WEBHOOK_SECRET: zod_1.z.string().min(1),
    APP_URL: zod_1.z.url().optional(),
    // CORS
    CORS_ORIGINS: zod_1.z.string().default("http://localhost:5173"),
    // Optional monitoring
    SENTRY_DSN: zod_1.z.url().optional(),
    SENTRY_TRACES_SAMPLE_RATE: zod_1.z.coerce.number().min(0).max(1).default(0.1),
    // Logging
    LOG_LEVEL: zod_1.z
        .enum(["fatal", "error", "warn", "info", "debug", "trace"])
        .default("info"),
    // System admin
    SYSTEM_ADMIN_EMAILS: zod_1.z.string().default(""),
    // Rate limiting
    RATE_LIMIT_WINDOW_MS: zod_1.z.coerce.number().int().positive().default(900000),
    RATE_LIMIT_MAX_REQUESTS: zod_1.z.coerce.number().int().positive().default(100),
    // Storage
    STORAGE_TYPE: zod_1.z.enum(["local", "s3", "r2"]).default("local"),
    STORAGE_LOCAL_PATH: zod_1.z.string().default("./uploads"),
    MAX_UPLOAD_SIZE: zod_1.z.coerce.number().int().positive().default(10485760),
    // Deployment metadata
    APP_VERSION: zod_1.z.string().default("0.0.0"),
    COMMIT_SHA: zod_1.z.string().default("unknown"),
    BUILD_TIME: zod_1.z.string().optional(),
});
// ── Track which values are defaults vs explicitly set ─────
const ENV_DEFAULT_MARKERS = {
    NODE_ENV: "development",
    PORT: "3000",
    REDIS_HOST: "localhost",
    REDIS_PORT: "6379",
    REDIS_PROVIDER: "local",
    DISABLE_REDIS: "false",
    ACCESS_TOKEN_EXPIRES_IN: "15m",
    REFRESH_TOKEN_EXPIRES_IN: "7d",
    BCRYPT_ROUNDS: "12",
    CORS_ORIGINS: "http://localhost:5173",
    LOG_LEVEL: "info",
    SENTRY_TRACES_SAMPLE_RATE: "0.1",
    SYSTEM_ADMIN_EMAILS: "",
    RATE_LIMIT_WINDOW_MS: "900000",
    RATE_LIMIT_MAX_REQUESTS: "100",
    STORAGE_TYPE: "local",
    STORAGE_LOCAL_PATH: "./uploads",
    MAX_UPLOAD_SIZE: "10485760",
    APP_VERSION: "0.0.0",
    COMMIT_SHA: "unknown",
};
function getConfigSourceSummary() {
    const summary = {};
    for (const key of Object.keys(ENV_DEFAULT_MARKERS)) {
        const envVal = process.env[key];
        if (envVal === undefined || envVal === "") {
            summary[key] = "default";
        }
        else if (envVal === ENV_DEFAULT_MARKERS[key]) {
            summary[key] = "explicit (matches default)";
        }
        else {
            summary[key] = "explicit";
        }
    }
    return summary;
}
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function exactOptionalString() {
    return zod_1.z.string().optional();
}
let validatedEnv = null;
function validateEnv() {
    if (validatedEnv)
        return validatedEnv;
    const isProduction = process.env.NODE_ENV === "production";
    // ── Production strict checks before schema parsing ──────
    if (isProduction) {
        const criticalErrors = [];
        if (process.env.NODE_ENV !== "production") {
            criticalErrors.push(`NODE_ENV must be "production" in production, got "${process.env.NODE_ENV}"`);
        }
        if (process.env.JWT_ACCESS_SECRET &&
            process.env.JWT_REFRESH_SECRET &&
            process.env.JWT_ACCESS_SECRET === process.env.JWT_REFRESH_SECRET) {
            criticalErrors.push("JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different strings in production");
        }
        if (criticalErrors.length > 0) {
            logger_1.default.error({
                type: "env_validation_production_critical",
                errors: criticalErrors,
            }, "Production environment critical validation failed");
            throw new Error(`Production environment validation failed:\n${criticalErrors.join("\n")}`);
        }
    }
    const result = envSchema.safeParse(process.env);
    // ── Log config source summary ───────────────────────────
    const configSource = getConfigSourceSummary();
    logger_1.default.info({ type: "env_config_source", sources: configSource }, "Environment config source summary (default vs explicit)");
    if (!result.success) {
        const errors = result.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
        }));
        logger_1.default.error({ type: "env_validation_failed", errors }, "Environment validation failed");
        if (isProduction) {
            throw new Error(`Environment validation failed:\n${JSON.stringify(errors, null, 2)}`);
        }
        // ── Development fallback ──────────────────────────────
        // Safe defaults go FIRST so hardcoded dev values are the base.
        // Then ...process.env is spread on top, letting any explicit env
        // vars override the defaults even if they were invalid in strict mode.
        logger_1.default.warn({ errors }, "Environment validation warnings - using dev fallback defaults");
        validatedEnv = envSchema.parse({
            // Hardcoded dev-safe defaults
            NODE_ENV: "development",
            PORT: 3000,
            DATABASE_URL: "postgresql://localhost:5432/saas_dev",
            JWT_ACCESS_SECRET: "dev_access_secret_do_not_use_in_production_32chars",
            JWT_REFRESH_SECRET: "dev_refresh_secret_do_not_use_in_production_32chars",
            FLW_PUBLIC_KEY: "FLWPUBK_TEST_dev",
            FLW_SECRET_KEY: "FLWSECK_TEST_dev",
            FLW_WEBHOOK_SECRET: "dev_webhook_hash_min_32_chars_long",
            // Explicit env vars on top (override defaults)
            ...process.env,
        });
    }
    else {
        validatedEnv = result.data;
    }
    return validatedEnv;
}
function getEnv() {
    if (!validatedEnv)
        return validateEnv();
    return validatedEnv;
}
