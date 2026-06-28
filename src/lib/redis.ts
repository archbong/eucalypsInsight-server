import IORedis from "ioredis";
import {
  getRedisConnection,
  getRedisProvider,
  closeRedisConnection,
  isRedisConnected,
  isRedisEnabled,
} from "./redis-provider";

// Backward-compatible exports
export function getRedis(): IORedis {
  const conn = getRedisConnection();
  if (!conn) {
    throw new Error("Redis is not available (disabled or not configured)");
  }
  return conn;
}

export async function closeRedis(): Promise<void> {
  await closeRedisConnection();
}

export { IORedis };

// New exports
export {
  getRedisProvider,
  isRedisConnected,
  getRedisConnection,
  isRedisEnabled,
};
