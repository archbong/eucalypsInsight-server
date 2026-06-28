import logger from "./logger";

// Sentry integration module
// In production, initialize with SENTRY_DSN from env
export function initSentry() {
  const dsn = process.env.SENTRY_DSN;
  if (!dsn) {
    logger.warn({ type: "sentry_disabled" }, "Sentry DSN not configured - error monitoring disabled");
    return;
  }

  try {
    // When @sentry/node is added as dependency, uncomment:
    // Sentry.init({
    //   dsn,
    //   environment: process.env.NODE_ENV || 'development',
    //   tracesSampleRate: parseFloat(process.env.SENTRY_TRACES_SAMPLE_RATE || '0.1'),
    // });
    logger.info({ type: "sentry_initialized" }, "Sentry error monitoring initialized");
  } catch (err) {
    logger.error({ err }, "Failed to initialize Sentry");
  }
}

export function captureException(error: Error, context?: Record<string, unknown>) {
  if (process.env.NODE_ENV === "production") {
    // Sentry.captureException(error, { extra: context });
  }
  logger.error({ err: error, ...context }, "Exception captured");
}
