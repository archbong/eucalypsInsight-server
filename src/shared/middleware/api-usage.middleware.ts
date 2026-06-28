import { Request, Response, NextFunction } from "express";
import { getRedisProvider } from "@lib/redis";
import { prisma } from "@lib/prisma";
import { Plans } from "@v1/internal/plans/plan.registry";
import { monetizationConfig } from "@shared/config/monetization.config";
import { randomUUID } from "crypto";
import logger from "@lib/logger";

export function apiUsageTracker(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  // Skip tracking for non-API routes
  if (!req.path.startsWith("/api/")) {
    return next();
  }

  // Skip if no organization context
  const organizationId = getOrganizationId(req);
  if (!organizationId) {
    return next();
  }

  // Attach request ID for idempotency
  const requestId = (req as any).requestId || randomUUID();
  (req as any).requestId = requestId;

  const start = Date.now();

  res.on("finish", () => {
    const responseTimeMs = Date.now() - start;
    recordUsageAsync(req, res, responseTimeMs, requestId);
  });

  next();
}

async function recordUsageAsync(
  req: Request,
  res: Response,
  responseTimeMs: number,
  requestId: string,
): Promise<void> {
  try {
    const organizationId = getOrganizationId(req);
    const apiKeyId = getApiKeyId(req);
    if (!organizationId) return;

    const redisProvider = getRedisProvider();

    // Fallback: if Redis is unavailable, just persist to DB and set headers from DB-derived data
    if (!redisProvider) {
      await recordUsageDbOnly(
        req,
        res,
        responseTimeMs,
        organizationId,
        apiKeyId,
      );
      return;
    }

    // Idempotency guard: skip if this request was already recorded
    const dedupKey = `request:${requestId}`;
    const alreadyRecorded = await redisProvider.setnx(dedupKey, "1");
    if (alreadyRecorded === 0) {
      return; // Already processed this request
    }
    // Set short TTL on dedup key (24h — enough for billing reconciliation)
    redisProvider.expire(dedupKey, 86400).catch(() => {});

    const now = new Date();
    const periodKey = getPeriodKey(now);

    // Redis counter (primary usage tracking)
    const usageKey = `api_usage:${organizationId}:${periodKey}`;
    const totalCalls = await redisProvider.incr(usageKey);

    // Set TTL on first creation (35 days)
    if (totalCalls === 1) {
      redisProvider
        .expire(usageKey, monetizationConfig.usageTtl)
        .catch(() => {});
    }

    // Get plan info
    const planKey = getPlanKey(req);
    const planConfig = Plans[planKey] || Plans.starter;
    const planLimit =
      planConfig?.limits?.api_calls ??
      monetizationConfig.defaultPlanLimits.api_calls;

    // Calculate remaining (enterprise = unlimited)
    let remaining: number;
    let overageCount = 0;

    if (planLimit === null) {
      // Enterprise: unlimited, no overage
      remaining = -1; // Indicates unlimited
    } else {
      remaining = Math.max(0, planLimit - totalCalls);

      // Overage tracking
      if (totalCalls > planLimit) {
        const overageKey = `api_overage:${organizationId}:${periodKey}`;
        overageCount = await redisProvider.incr(overageKey);
        if (overageCount === 1) {
          redisProvider
            .expire(overageKey, monetizationConfig.usageTtl)
            .catch(() => {});
        }
      }
    }

    // Set rate limit headers on response (if response not yet sent)
    if (!res.headersSent) {
      res.setHeader(
        "X-RateLimit-Limit",
        String(planLimit === null ? "∞" : planLimit),
      );
      res.setHeader(
        "X-RateLimit-Remaining",
        String(planLimit === null ? "∞" : remaining),
      );
      res.setHeader("X-RateLimit-Used", String(totalCalls));
      res.setHeader(
        "X-RateLimit-Overage",
        String(planLimit === null ? 0 : Math.max(0, totalCalls - planLimit)),
      );
      res.setHeader(
        "X-RateLimit-Reset",
        String(Math.ceil(getEndOfMonth(now).getTime() / 1000)),
      );
    }

    // Async DB write (fire-and-forget, don't await)
    if (apiKeyId) {
      prisma.apiUsage
        .create({
          data: {
            organizationId,
            apiKeyId,
            endpoint: req.originalUrl || req.url,
            method: req.method,
            statusCode: res.statusCode,
            responseTimeMs,
          },
        })
        .catch((err: Error) => {
          logger.error({ err }, "[ApiUsage] Failed to persist usage record");
        });
    }
  } catch (err: unknown) {
    // Silently fail - never crash the request for metering
    const message = err instanceof Error ? err.message : String(err);
    logger.error({ err: message }, "[ApiUsage] Tracking error");
  }
}

/**
 * DB-only fallback when Redis is unavailable.
 * Sets rate limit headers from DB-derived counts.
 */
async function recordUsageDbOnly(
  req: Request,
  res: Response,
  responseTimeMs: number,
  organizationId: string,
  apiKeyId: string | null,
): Promise<void> {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const totalCalls = await prisma.apiUsage.count({
      where: {
        organizationId,
        createdAt: { gte: startOfMonth },
      },
    });

    const planKey = getPlanKey(req);
    const planConfig = Plans[planKey] || Plans.starter;
    const planLimit =
      planConfig?.limits?.api_calls ??
      monetizationConfig.defaultPlanLimits.api_calls;

    let remaining: number;
    if (planLimit === null) {
      remaining = -1;
    } else {
      remaining = Math.max(0, planLimit - totalCalls);
    }

    if (!res.headersSent) {
      res.setHeader(
        "X-RateLimit-Limit",
        String(planLimit === null ? "∞" : planLimit),
      );
      res.setHeader(
        "X-RateLimit-Remaining",
        String(planLimit === null ? "∞" : remaining),
      );
      res.setHeader("X-RateLimit-Used", String(totalCalls));
      res.setHeader(
        "X-RateLimit-Overage",
        String(planLimit === null ? 0 : Math.max(0, totalCalls - planLimit)),
      );
      res.setHeader(
        "X-RateLimit-Reset",
        String(Math.ceil(getEndOfMonth(now).getTime() / 1000)),
      );
    }

    if (apiKeyId) {
      prisma.apiUsage
        .create({
          data: {
            organizationId,
            apiKeyId,
            endpoint: req.originalUrl || req.url,
            method: req.method,
            statusCode: res.statusCode,
            responseTimeMs,
          },
        })
        .catch((err: Error) => {
          logger.error(
            { err },
            "[ApiUsage] Failed to persist usage record (DB fallback)",
          );
        });
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    logger.error({ err: message }, "[ApiUsage] DB-only tracking error");
  }
}

function getOrganizationId(req: Request): string | null {
  return req.org?.id || (req.auth as any)?.organizationId || null;
}

function getApiKeyId(req: Request): string | null {
  return (req as any).apiKeyId || null;
}

function getPlanKey(req: Request): string {
  // Try multiple sources for plan info
  if (req.org?.plan) return req.org.plan;
  if ((req as any).apiKey?.plan) return (req as any).apiKey.plan;
  return "starter";
}

function getPeriodKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

function getEndOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
}
