"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.isRedisEnabled = exports.getRedisConnection = exports.isRedisConnected = exports.getRedisProvider = exports.IORedis = void 0;
exports.getRedis = getRedis;
exports.closeRedis = closeRedis;
const ioredis_1 = __importDefault(require("ioredis"));
exports.IORedis = ioredis_1.default;
const redis_provider_1 = require("./redis-provider");
Object.defineProperty(exports, "getRedisConnection", { enumerable: true, get: function () { return redis_provider_1.getRedisConnection; } });
Object.defineProperty(exports, "getRedisProvider", { enumerable: true, get: function () { return redis_provider_1.getRedisProvider; } });
Object.defineProperty(exports, "isRedisConnected", { enumerable: true, get: function () { return redis_provider_1.isRedisConnected; } });
Object.defineProperty(exports, "isRedisEnabled", { enumerable: true, get: function () { return redis_provider_1.isRedisEnabled; } });
// Backward-compatible exports
function getRedis() {
    const conn = (0, redis_provider_1.getRedisConnection)();
    if (!conn) {
        throw new Error("Redis is not available (disabled or not configured)");
    }
    return conn;
}
async function closeRedis() {
    await (0, redis_provider_1.closeRedisConnection)();
}
