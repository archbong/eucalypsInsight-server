import IORedis from "ioredis";
import logger from "./logger";

// ── Types ─────────────────────────────────────────────────

export interface RedisProvider {
  get(key: string): Promise<string | null>;
  set(key: string, value: string, ttlSeconds?: number): Promise<void>;
  del(key: string): Promise<void>;
  incr(key: string): Promise<number>;
  expire(key: string, seconds: number): Promise<void>;
  setnx(key: string, value: string): Promise<number>;
  ping(): Promise<boolean>;
  getConnection(): IORedis;
  isConnected(): boolean;
}

// ── State tracking ────────────────────────────────────────

let redisAvailable = false;

// ── Helpers ───────────────────────────────────────────────

function isRedissUrl(url: string): boolean {
  return url.startsWith("rediss://") || url.startsWith("redis://");
}

// ── Create Redis connection ───────────────────────────────

function createRedisConnection(url: string, password?: string): IORedis {
  const redis = new IORedis(url, {
    password: password || undefined,
    maxRetriesPerRequest: null,
    retryStrategy(times) {
      if (times > 3) {
        logger.warn(
          { redisRetries: times },
          "Redis unavailable — background jobs disabled",
        );
        return null;
      }
      return Math.min(times * 300, 3000);
    },
    connectTimeout: 5000,
    lazyConnect: true,
    enableOfflineQueue: true,
    showFriendlyErrorStack: false,
    tls: url.startsWith("rediss://") ? {} : undefined,
  });

  redis.on("error", () => {
    // Silently swallow — retryStrategy handles logging
  });

  redis.on("connect", () => {
    redisAvailable = true;
    logger.info({ type: "redis_connected" }, "Redis connected");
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

let provider: RedisProvider | null = null;
let ioRedisInstance: IORedis | null = null;

export function getRedisProvider(): RedisProvider | null {
  if (provider) return provider;

  const disabled = process.env.DISABLE_REDIS === "true";
  if (disabled) {
    logger.info(
      { type: "redis_disabled" },
      "Redis disabled via DISABLE_REDIS=true",
    );
    return null;
  }

  // Determine the connection URL
  const url =
    process.env.UPSTASH_REDIS_REST_URL ||
    process.env.REDIS_URL ||
    process.env.REDIS_HOST ||
    null;

  if (!url) {
    logger.info(
      { type: "redis_skipped" },
      "No Redis configured — background jobs disabled",
    );
    return null;
  }

  // If it's a full URL (rediss:// or redis://), use it directly
  if (isRedissUrl(url)) {
    const password =
      process.env.UPSTASH_REDIS_REST_TOKEN ||
      process.env.REDIS_PASSWORD ||
      extractPasswordFromUrl(url) ||
      undefined;

    ioRedisInstance = createRedisConnection(url, password);
  } else {
    // Assume it's a hostname for local Redis
    const port = Number(process.env.REDIS_PORT) || 6379;
    const password = process.env.REDIS_PASSWORD || undefined;
    const connectionUrl = `redis://${password ? `:${password}@` : ""}${url}:${port}`;
    ioRedisInstance = createRedisConnection(connectionUrl);
  }

  // Wrap in provider interface
  provider = {
    async get(key: string) {
      if (!redisAvailable) return null;
      try {
        return await ioRedisInstance!.get(key);
      } catch {
        return null;
      }
    },
    async set(key: string, value: string, ttlSeconds?: number) {
      if (!redisAvailable) return;
      try {
        if (ttlSeconds)
          await ioRedisInstance!.set(key, value, "EX", ttlSeconds);
        else await ioRedisInstance!.set(key, value);
      } catch {
        /* silently fail */
      }
    },
    async del(key: string) {
      if (!redisAvailable) return;
      try {
        await ioRedisInstance!.del(key);
      } catch {
        /* silently fail */
      }
    },
    async incr(key: string) {
      if (!redisAvailable) return 0;
      try {
        return await ioRedisInstance!.incr(key);
      } catch {
        return 0;
      }
    },
    async expire(key: string, seconds: number) {
      if (!redisAvailable) return;
      try {
        await ioRedisInstance!.expire(key, seconds);
      } catch {
        /* silently fail */
      }
    },
    async setnx(key: string, value: string) {
      if (!redisAvailable) return 0;
      try {
        return await ioRedisInstance!.setnx(key, value);
      } catch {
        return 0;
      }
    },
    async ping() {
      try {
        await ioRedisInstance!.ping();
        redisAvailable = true;
        return true;
      } catch {
        redisAvailable = false;
        return false;
      }
    },
    getConnection() {
      return ioRedisInstance!;
    },
    isConnected() {
      return redisAvailable;
    },
  };

  return provider;
}

function extractPasswordFromUrl(url: string): string | null {
  try {
    const u = new URL(url);
    return u.password || null;
  } catch {
    return null;
  }
}

export function getRedisConnection(): IORedis | null {
  if (!ioRedisInstance) {
    getRedisProvider();
  }
  return ioRedisInstance;
}

export function isRedisEnabled(): boolean {
  return !(process.env.DISABLE_REDIS === "true");
}

export function isRedisConnected(): boolean {
  return redisAvailable;
}

export async function closeRedisConnection(): Promise<void> {
  if (ioRedisInstance) {
    try {
      await ioRedisInstance.quit();
    } catch {
      /* already closed */
    }
    ioRedisInstance = null;
    provider = null;
    redisAvailable = false;
  }
}
