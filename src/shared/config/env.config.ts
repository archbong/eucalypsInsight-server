import { z } from "zod";
import logger from "@lib/logger";

const envSchema = z.object({
  NODE_ENV: z
    .enum(["development", "production", "test"])
    .default("development"),
  PORT: z.coerce.number().int().positive().default(3000),

  // Database
  DATABASE_URL: z.url().min(1),

  // JWT
  JWT_ACCESS_SECRET: z.string().min(32),
  JWT_REFRESH_SECRET: z.string().min(32),
  ACCESS_TOKEN_EXPIRES_IN: z.string().default("15m"),
  REFRESH_TOKEN_EXPIRES_IN: z.string().default("7d"),
  BCRYPT_ROUNDS: z.coerce.number().int().min(10).default(12),

  // Redis
  REDIS_HOST: z.string().default("localhost"),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  REDIS_PROVIDER: z.enum(["local", "upstash"]).default("local"),
  DISABLE_REDIS: z.coerce.boolean().default(false),
  UPSTASH_REDIS_REST_URL: z.url().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional(),
  REDIS_PASSWORD: z.string().optional(),

  // Flutterwave
  FLW_PUBLIC_KEY: z.string().min(1),
  FLW_SECRET_KEY: z.string().min(1),
  FLW_ENCRYPTION_KEY: z.string().optional(),
  FLW_WEBHOOK_SECRET: z.string().min(1),
  APP_URL: z.url().optional(),

  // CORS
  CORS_ORIGINS: z.string().default("http://localhost:5173"),

  // Optional monitoring
  SENTRY_DSN: z.url().optional(),
  SENTRY_TRACES_SAMPLE_RATE: z.coerce.number().min(0).max(1).default(0.1),

  // Logging
  LOG_LEVEL: z
    .enum(["fatal", "error", "warn", "info", "debug", "trace"])
    .default("info"),

  // System admin
  SYSTEM_ADMIN_EMAILS: z.string().default(""),

  // Rate limiting
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(900_000),
  RATE_LIMIT_MAX_REQUESTS: z.coerce.number().int().positive().default(100),

  // Storage
  STORAGE_TYPE: z.enum(["local", "s3", "r2"]).default("local"),
  STORAGE_LOCAL_PATH: z.string().default("./uploads"),
  MAX_UPLOAD_SIZE: z.coerce.number().int().positive().default(10_485_760),

  // Deployment metadata
  APP_VERSION: z.string().default("0.0.0"),
  COMMIT_SHA: z.string().default("unknown"),
  BUILD_TIME: z.string().optional(),
});

export type EnvConfig = z.infer<typeof envSchema>;

// ── Track which values are defaults vs explicitly set ─────
const ENV_DEFAULT_MARKERS: Record<string, string> = {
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

function getConfigSourceSummary(): Record<string, string> {
  const summary: Record<string, string> = {};
  for (const key of Object.keys(ENV_DEFAULT_MARKERS)) {
    const envVal = process.env[key];
    if (envVal === undefined || envVal === "") {
      summary[key] = "default";
    } else if (envVal === ENV_DEFAULT_MARKERS[key]) {
      summary[key] = "explicit (matches default)";
    } else {
      summary[key] = "explicit";
    }
  }
  return summary;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
function exactOptionalString() {
  return z.string().optional();
}

export { exactOptionalString as EXACT_OPTIONAL_PROPERTY_TYPES };

let validatedEnv: EnvConfig | null = null;

export function validateEnv(): EnvConfig {
  if (validatedEnv) return validatedEnv;

  const isProduction = process.env.NODE_ENV === "production";

  // ── Production strict checks before schema parsing ──────
  if (isProduction) {
    const criticalErrors: string[] = [];

    if (process.env.NODE_ENV !== "production") {
      criticalErrors.push(
        `NODE_ENV must be "production" in production, got "${process.env.NODE_ENV}"`,
      );
    }

    if (
      process.env.JWT_ACCESS_SECRET &&
      process.env.JWT_REFRESH_SECRET &&
      process.env.JWT_ACCESS_SECRET === process.env.JWT_REFRESH_SECRET
    ) {
      criticalErrors.push(
        "JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be different strings in production",
      );
    }

    if (criticalErrors.length > 0) {
      logger.error(
        {
          type: "env_validation_production_critical",
          errors: criticalErrors,
        },
        "Production environment critical validation failed",
      );
      throw new Error(
        `Production environment validation failed:\n${criticalErrors.join("\n")}`,
      );
    }
  }

  const result = envSchema.safeParse(process.env);

  // ── Log config source summary ───────────────────────────
  const configSource = getConfigSourceSummary();
  logger.info(
    { type: "env_config_source", sources: configSource },
    "Environment config source summary (default vs explicit)",
  );

  if (!result.success) {
    const errors = result.error.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    }));

    logger.error(
      { type: "env_validation_failed", errors },
      "Environment validation failed",
    );

    if (isProduction) {
      throw new Error(
        `Environment validation failed:\n${JSON.stringify(errors, null, 2)}`,
      );
    }

    // ── Development fallback ──────────────────────────────
    // Safe defaults go FIRST so hardcoded dev values are the base.
    // Then ...process.env is spread on top, letting any explicit env
    // vars override the defaults even if they were invalid in strict mode.
    logger.warn(
      { errors },
      "Environment validation warnings - using dev fallback defaults",
    );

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
  } else {
    validatedEnv = result.data;
  }

  return validatedEnv;
}

export function getEnv(): EnvConfig {
  if (!validatedEnv) return validateEnv();
  return validatedEnv;
}
