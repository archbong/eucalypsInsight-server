import { Request, Response } from "express";
import {
  isRedisEnabled,
  isRedisConnected,
  getRedisProvider,
} from "@lib/redis";

export async function redisHealthCheck(
  req: Request,
  res: Response,
): Promise<void> {
  const enabled = isRedisEnabled();

  if (!enabled) {
    res.status(200).json({
      provider: "none",
      connected: false,
      enabled: false,
      status: "disabled",
    });
    return;
  }

  const provider = getRedisProvider();
  const connected = isRedisConnected();

  let latencyMs: number | null = null;
  if (provider && connected) {
    const start = Date.now();
    const ok = await provider.ping();
    latencyMs = ok ? Date.now() - start : null;
  }

  res.status(connected ? 200 : 503).json({
    provider: process.env.REDIS_PROVIDER || "local",
    connected,
    enabled,
    latencyMs,
    uptime: process.uptime(),
  });
}
