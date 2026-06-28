"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.withRetry = withRetry;
const logger_1 = __importDefault(require("./logger"));
async function withRetry(fn, options = {}, context) {
    const { maxRetries = 3, baseDelayMs = 200, maxDelayMs = 5000 } = options;
    let lastError;
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
        try {
            return await fn();
        }
        catch (error) {
            lastError = error;
            if (attempt < maxRetries) {
                const delay = Math.min(baseDelayMs * Math.pow(2, attempt - 1), maxDelayMs);
                logger_1.default.warn({ attempt, maxRetries, delayMs: delay, error: lastError.message, context }, `Retry attempt ${attempt}/${maxRetries}`);
                await new Promise((resolve) => setTimeout(resolve, delay));
            }
        }
    }
    logger_1.default.error({ maxRetries, error: lastError?.message, context }, `All ${maxRetries} retry attempts failed`);
    throw lastError;
}
