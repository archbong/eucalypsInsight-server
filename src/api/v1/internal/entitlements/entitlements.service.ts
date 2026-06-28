import { Plans } from "@v1/internal/plans/plan.registry";
import { getRedisProvider } from "@lib/redis";
import type { RedisProvider } from "@lib/redis-provider";
import type { Entitlements } from "@shared/entitlements/types";

// ── Historical months per plan ──────────────────────────────

const HISTORICAL_MONTHS: Record<string, number> = {
  free: 1,
  starter: 3,
  growth: 12,
  enterprise: 24,
};

// ── Analytics granularity per plan ──────────────────────────

const ANALYTICS_GRANULARITY: Record<
  string,
  Entitlements["analyticsGranularity"]
> = {
  free: "none",
  starter: "monthly",
  growth: "weekly",
  enterprise: "daily",
};

// ── Redis cache helpers ─────────────────────────────────────

function cacheKey(orgId: string): string {
  return `ent:${orgId}`;
}

const CACHE_TTL = 300; // 5 minutes

function getRedis(): RedisProvider | null {
  return getRedisProvider();
}

/**
 * Invalidate cached entitlements for a given organization.
 * Call this when a plan changes or is upgraded.
 */
export async function invalidateEntitlementsCache(
  orgId: string,
): Promise<void> {
  const redis = getRedis();
  if (redis) {
    await redis.del(cacheKey(orgId));
  }
}

// ── Entitlement derivation ──────────────────────────────────

interface OrgContext {
  id: string;
  plan: string;
  industry: string;
}

/**
 * Compute entitlements for an organization based on its plan.
 * Results are cached in Redis (TTL: 5 min) keyed by `ent:{orgId}`.
 */
export async function getEntitlements(org: OrgContext): Promise<Entitlements> {
  const redis = getRedis();

  // ── Try cache first ───────────────────────────────────────
  if (redis) {
    const cached = await redis.get(cacheKey(org.id));
    if (cached) {
      try {
        return JSON.parse(cached) as Entitlements;
      } catch {
        // Corrupt cache — recompute
      }
    }
  }

  // ── Compute ───────────────────────────────────────────────
  const planConfig = Plans[org.plan];

  if (!planConfig) {
    // Fallback for unknown plans — treat as free tier
    const entitlements: Entitlements = computeEntitlements("free");
    return entitlements;
  }

  const entitlements = computeEntitlements(org.plan, planConfig);

  // ── Store in cache ────────────────────────────────────────
  if (redis) {
    await redis.set(cacheKey(org.id), JSON.stringify(entitlements), CACHE_TTL);
  }

  return entitlements;
}

function computeEntitlements(
  plan: string,
  planConfig?: (typeof Plans)[string],
): Entitlements {
  const features: Record<string, boolean> = {};
  const limits: Record<string, number | null> = {};

  if (planConfig) {
    // Spread plan features
    for (const [key, value] of Object.entries(planConfig.features)) {
      features[key] = value;
    }
    // Spread plan limits
    for (const [key, value] of Object.entries(planConfig.limits)) {
      limits[key] = value;
    }
  }

  const hasAnalytics = planConfig?.features?.analytics === true;
  const isGrowthOrAbove = plan === "growth" || plan === "enterprise";

  return {
    canExportCSV: hasAnalytics,
    canExportPDF: isGrowthOrAbove,
    maxHistoricalMonths: HISTORICAL_MONTHS[plan] ?? 1,
    canSeeForecast: isGrowthOrAbove,
    analyticsGranularity: ANALYTICS_GRANULARITY[plan] ?? "none",
    features,
    limits,
    plan,
  };
}
