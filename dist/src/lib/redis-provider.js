"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getRedisProvider = getRedisProvider;
exports.getRedisConnection = getRedisConnection;
exports.isRedisEnabled = isRedisEnabled;
exports.isRedisConnected = isRedisConnected;
exports.closeRedisConnection = closeRedisConnection;
const ioredis_1 = __importDefault(require("ioredis"));
const logger_1 = __importDefault(require("./logger"));
// ── State tracking ────────────────────────────────────────
let redisAvailable = false;
// ── Helpers ───────────────────────────────────────────────
function isRedissUrl(url) {
    return url.startsWith("rediss://") || url.startsWith("redis://");
}
// ── Create Redis connection ───────────────────────────────
function createRedisConnection(url, password) {
    const redis = new ioredis_1.default(url, {
        password: password || undefined,
        maxRetriesPerRequest: 3,
        retryStrategy(times) {
            if (times > 3) {
                logger_1.default.warn({ redisRetries: times }, "Redis unavailable — background jobs disabled");
                return null;
            }
            return Math.min(times * 300, 3000);
        },
        connectTimeout: 5000,
        lazyConnect: true,
        enableOfflineQueue: false,
        showFriendlyErrorStack: false,
        tls: url.startsWith("rediss://") ? {} : undefined,
    });
    redis.on("error", () => {
        // Silently swallow — retryStrategy handles logging
    });
    redis.on("connect", () => {
        redisAvailable = true;
        logger_1.default.info({ type: "redis_connected" }, "Redis connected");
    });
    redis.on("ready", () => {
        redisAvailable = true;
    });
    redis.on("close", () => {
        redisAvailable = false;
    });
    return redis;
}
// ── Singleton ─────────────────────────────────────────────
let provider = null;
let ioRedisInstance = null;
function getRedisProvider() {
    if (provider)
        return provider;
    const disabled = process.env.DISABLE_REDIS === "true";
    if (disabled) {
        logger_1.default.info({ type: "redis_disabled" }, "Redis disabled via DISABLE_REDIS=true");
        return null;
    }
    // Determine the connection URL
    const url = process.env.UPSTASH_REDIS_REST_URL ||
        process.env.REDIS_URL ||
        process.env.REDIS_HOST ||
        null;
    if (!url) {
        logger_1.default.info({ type: "redis_skipped" }, "No Redis configured — background jobs disabled");
        return null;
    }
    // If it's a full URL (rediss:// or redis://), use it directly
    if (isRedissUrl(url)) {
        const password = process.env.UPSTASH_REDIS_REST_TOKEN ||
            process.env.REDIS_PASSWORD ||
            extractPasswordFromUrl(url) ||
            undefined;
        ioRedisInstance = createRedisConnection(url, password);
    }
    else {
        // Assume it's a hostname for local Redis
        const port = Number(process.env.REDIS_PORT) || 6379;
        const password = process.env.REDIS_PASSWORD || undefined;
        const connectionUrl = `redis://${password ? `:${password}@` : ""}${url}:${port}`;
        ioRedisInstance = createRedisConnection(connectionUrl);
    }
    // Wrap in provider interface
    provider = {
        async get(key) {
            if (!redisAvailable)
                return null;
            try {
                return await ioRedisInstance.get(key);
            }
            catch {
                return null;
            }
        },
        async set(key, value, ttlSeconds) {
            if (!redisAvailable)
                return;
            try {
                if (ttlSeconds)
                    await ioRedisInstance.set(key, value, "EX", ttlSeconds);
                else
                    await ioRedisInstance.set(key, value);
            }
            catch {
                /* silently fail */
            }
        },
        async del(key) {
            if (!redisAvailable)
                return;
            try {
                await ioRedisInstance.del(key);
            }
            catch {
                /* silently fail */
            }
        },
        async incr(key) {
            if (!redisAvailable)
                return 0;
            try {
                return await ioRedisInstance.incr(key);
            }
            catch {
                return 0;
            }
        },
        async expire(key, seconds) {
            if (!redisAvailable)
                return;
            try {
                await ioRedisInstance.expire(key, seconds);
            }
            catch {
                /* silently fail */
            }
        },
        async setnx(key, value) {
            if (!redisAvailable)
                return 0;
            try {
                return await ioRedisInstance.setnx(key, value);
            }
            catch {
                return 0;
            }
        },
        async ping() {
            try {
                await ioRedisInstance.ping();
                redisAvailable = true;
                return true;
            }
            catch {
                redisAvailable = false;
                return false;
            }
        },
        getConnection() {
            return ioRedisInstance;
        },
        isConnected() {
            return redisAvailable;
        },
    };
    return provider;
}
function extractPasswordFromUrl(url) {
    try {
        const u = new URL(url);
        return u.password || null;
    }
    catch {
        return null;
    }
}
function getRedisConnection() {
    if (!ioRedisInstance) {
        getRedisProvider();
    }
    return ioRedisInstance;
}
function isRedisEnabled() {
    return !(process.env.DISABLE_REDIS === "true");
}
function isRedisConnected() {
    return redisAvailable;
}
async function closeRedisConnection() {
    if (ioRedisInstance) {
        try {
            await ioRedisInstance.quit();
        }
        catch {
            /* already closed */
        }
        ioRedisInstance = null;
        provider = null;
        redisAvailable = false;
    }
}
