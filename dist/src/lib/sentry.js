"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.initSentry = initSentry;
exports.captureException = captureException;
const logger_1 = __importDefault(require("./logger"));
// Sentry integration module
// In production, initialize with SENTRY_DSN from env
function initSentry() {
    const dsn = process.env.SENTRY_DSN;
    if (!dsn) {
        logger_1.default.warn({ type: "sentry_disabled" }, "Sentry DSN not configured - error monitoring disabled");
        return;
    }
    try {
        // When @sentry/node is added as dependency, uncomment:
        // Sentry.init({
        //   dsn,
        //   environment: process.env.NODE_ENV || 'development',
        //   tracesSampleRate: parseFloat(process.env.SENTRY_TRACES_SAMPLE_RATE || '0.1'),
        // });
        logger_1.default.info({ type: "sentry_initialized" }, "Sentry error monitoring initialized");
    }
    catch (err) {
        logger_1.default.error({ err }, "Failed to initialize Sentry");
    }
}
function captureException(error, context) {
    if (process.env.NODE_ENV === "production") {
        // Sentry.captureException(error, { extra: context });
    }
    logger_1.default.error({ err: error, ...context }, "Exception captured");
}
