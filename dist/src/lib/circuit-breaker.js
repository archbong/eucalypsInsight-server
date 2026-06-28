"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.CircuitBreaker = void 0;
const logger_1 = __importDefault(require("./logger"));
class CircuitBreaker {
    constructor(options = {}) {
        this.state = "CLOSED";
        this.failureCount = 0;
        this.successCount = 0;
        this.lastFailureTime = 0;
        this.options = {
            failureThreshold: options.failureThreshold ?? 5,
            successThreshold: options.successThreshold ?? 2,
            timeoutMs: options.timeoutMs ?? 30000,
            name: options.name ?? "unknown",
        };
    }
    async execute(fn) {
        if (this.state === "OPEN") {
            if (Date.now() - this.lastFailureTime >= this.options.timeoutMs) {
                this.state = "HALF_OPEN";
                logger_1.default.warn({ circuitBreaker: this.options.name }, "Circuit breaker: HALF_OPEN");
            }
            else {
                throw new Error(`Circuit breaker OPEN for ${this.options.name}`);
            }
        }
        try {
            const result = await fn();
            this.onSuccess();
            return result;
        }
        catch (error) {
            this.onFailure();
            throw error;
        }
    }
    onSuccess() {
        if (this.state === "HALF_OPEN") {
            this.successCount++;
            if (this.successCount >= this.options.successThreshold) {
                this.reset();
                logger_1.default.info({ circuitBreaker: this.options.name }, "Circuit breaker: CLOSED (recovered)");
            }
        }
        else {
            this.reset();
        }
    }
    onFailure() {
        this.failureCount++;
        this.lastFailureTime = Date.now();
        if (this.failureCount >= this.options.failureThreshold) {
            this.state = "OPEN";
            logger_1.default.error({ circuitBreaker: this.options.name, failureCount: this.failureCount }, "Circuit breaker: OPEN");
        }
    }
    getState() {
        return this.state;
    }
    reset() {
        this.state = "CLOSED";
        this.failureCount = 0;
        this.successCount = 0;
    }
}
exports.CircuitBreaker = CircuitBreaker;
