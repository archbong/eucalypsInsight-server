import { Request, Response, NextFunction } from "express";
import { getRedisProvider } from "@lib/redis";
import { prisma } from "@lib/prisma";
import { Plans } from "@v1/internal/plans/plan.registry";
import { monetizationConfig } from "@shared/config/monetization.config";
import { randomUUID } from "crypto";
import logger from "@lib/logger";

export function requireApiQuota(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  // Skip quota check if no organization context (e.g., public unauthenticated routes)
  const organizationId = req.org?.id || (req.auth as any)?.organizationId;
  if (!organizationId) {
    return next();
  }

  // Attach request ID for tracing if not already set
  if (!(req as any).requestId) {
    (req as any).requestId = randomUUID();
  }

  checkQuota(req)
    .then((result) => {
      req.isOverage = result.isOverage;
      req.planLimit = result.planLimit;
      req.currentUsage = result.currentUsage;

      if (result.isOverage && monetizationConfig.hardLimitMode) {
        res.status(429).json({
          success: false,
          message:
            "API quota exceeded. Please upgrade your plan or wait for the next billing period.",
          error: "QUOTA_EXCEEDED",
          limit: result.planLimit,
          usage: result.currentUsage,
        });
        return;
      }

      next();
    })
    .catch((err) => {
      // Fail open - don't block requests if quota check fails
      logger.error({ err }, "[requireApiQuota] Error");
      next();
    });
}

interface QuotaResult {
  isOverage: boolean;
  planLimit: number | null; // null = unlimited (enterprise)
  currentUsage: number;
}

async function checkQuota(req: Request): Promise<QuotaResult> {
  const organizationId = req.org?.id || (req.auth as any)?.organizationId;
  if (!organizationId) {
    return { isOverage: false, planLimit: Infinity, currentUsage: 0 };
  }

  const planKey = getPlanKey(req);
  const planConfig = Plans[planKey];
  const planLimit =
    planConfig?.limits?.api_calls ??
    monetizationConfig.defaultPlanLimits.api_calls;

  // Enterprise has no limit
  if (planLimit === null) {
    return { isOverage: false, planLimit: null, currentUsage: 0 };
  }

  const now = new Date();
  const periodKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const redisProvider = getRedisProvider();
  const usageKey = `api_usage:${organizationId}:${periodKey}`;

  if (redisProvider) {
    try {
      // PRIMARY: Redis counter
      const redisUsage = await redisProvider.get(usageKey);
      if (redisUsage !== null) {
        const currentUsage = parseInt(redisUsage, 10) || 0;
        return {
          isOverage: currentUsage >= planLimit,
          planLimit,
          currentUsage,
        };
      }
    } catch {
      // Redis failed, fall through to DB
    }
  }

  // FALLBACK: DB aggregate query
  try {
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const endOfMonth = new Date(
      now.getFullYear(),
      now.getMonth() + 1,
      0,
      23,
      59,
      59,
      999,
    );

    const usageCount = await prisma.apiUsage.count({
      where: {
        organizationId,
        createdAt: {
          gte: startOfMonth,
          lte: endOfMonth,
        },
      },
    });

    return {
      isOverage: usageCount >= planLimit,
      planLimit,
      currentUsage: usageCount,
    };
  } catch {
    // Complete failure - allow the request through
    return { isOverage: false, planLimit, currentUsage: 0 };
  }
}

function getPlanKey(req: Request): string {
  if (req.org?.plan) return req.org.plan;
  if ((req as any).apiKey?.plan) return (req as any).apiKey.plan;
  return "starter";
}
