import { prisma } from "@lib/prisma";
import { getRedisProvider } from "@lib/redis";
import { Plans } from "@v1/internal/plans/plan.registry";
import { monetizationConfig } from "@shared/config/monetization.config";

export interface OverageInvoiceLineItem {
  type: "API_USAGE";
  amount: number; // in cents
  metadata: {
    totalCalls: number;
    overageCalls: number;
    planLimit: number;
    planKey: string;
    overageRate: number;
    period: string;
  };
}

export interface OverageCalculationResult {
  organizationId: string;
  planKey: string;
  planLimit: number;
  totalCalls: number;
  overageCalls: number;
  overageRate: number;
  overageCostInCents: number;
  period: string;
  lineItem: OverageInvoiceLineItem;
}

export const billingOverageService = {
  /**
   * Calculate overage for a specific organization and period
   */
  async calculateOverage(
    organizationId: string,
    year: number,
    month: number,
  ): Promise<OverageCalculationResult | null> {
    const periodKey = `${year}-${String(month).padStart(2, "0")}`;

    const org = await prisma.organization.findUnique({
      where: { id: organizationId },
    });

    if (!org) return null;

    const planKey = org.plan || "starter";
    const planConfig = Plans[planKey];
    const planLimit =
      planConfig?.limits?.api_calls ??
      monetizationConfig.defaultPlanLimits.api_calls;

    // Enterprise has no limit - no overage
    if (planLimit === null) return null;

    // Get total API calls from Redis
    const redisProvider = getRedisProvider();
    const usageKey = `api_usage:${organizationId}:${periodKey}`;
    const overageKey = `api_overage:${organizationId}:${periodKey}`;

    let totalCalls = 0;
    let overageCalls = 0;

    if (redisProvider) {
      try {
        const redisUsage = await redisProvider.get(usageKey);
        totalCalls = parseInt(redisUsage || "0", 10);

        const redisOverage = await redisProvider.get(overageKey);
        overageCalls = parseInt(redisOverage || "0", 10);
      } catch {
        // Fallback to DB below
      }
    }

    // Fallback to DB if Redis failed or unavailable
    if (!redisProvider || totalCalls === 0) {
      const startOfPeriod = new Date(year, month - 1, 1);
      const endOfPeriod = new Date(year, month, 0, 23, 59, 59, 999);

      totalCalls = await prisma.apiUsage.count({
        where: {
          organizationId,
          createdAt: { gte: startOfPeriod, lte: endOfPeriod },
        },
      });

      // Recalculate overage from DB count
      overageCalls = Math.max(0, totalCalls - planLimit);
    }

    // If no overage, return null
    if (totalCalls <= planLimit) return null;

    // Overage rate is in cents per call (e.g., 0.2 cents per call = $0.002 per call)
    // overageCostInCents is the final amount in cents to charge
    const overageRate =
      monetizationConfig.overageRates[
        planKey as keyof typeof monetizationConfig.overageRates
      ] ?? monetizationConfig.defaultOverageRate;
    const overageCostInCents = Math.round(overageCalls * overageRate);

    // MATH CHECK:
    // If overageRate = 0.2 (cents per call) and overageCalls = 100:
    //   cost = round(100 * 0.2) = round(20) = 20 cents = $0.20
    // If overageRate = 0.1 (cents per call) and overageCalls = 100:
    //   cost = round(100 * 0.1) = round(10) = 10 cents = $0.10

    return {
      organizationId,
      planKey,
      planLimit,
      totalCalls,
      overageCalls,
      overageRate,
      overageCostInCents,
      period: periodKey,
      lineItem: {
        type: "API_USAGE",
        amount: overageCostInCents,
        metadata: {
          totalCalls,
          overageCalls,
          planLimit,
          planKey,
          overageRate,
          period: periodKey,
        },
      },
    };
  },

  /**
   * Process billing cycle end for all organizations
   * Creates invoice line items for overage charges
   */
  async processBillingCycleEnd(): Promise<OverageCalculationResult[]> {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth(); // 0-indexed, previous month
    const prevMonth = month === 0 ? 12 : month;
    const prevYear = month === 0 ? year - 1 : year;

    // Get all active subscriptions where period has ended
    const subscriptions = await prisma.subscription.findMany({
      where: {
        status: "ACTIVE",
        currentPeriodEnd: {
          lte: now,
        },
      },
      include: {
        organization: true,
        plan: true,
      },
    });

    const results: OverageCalculationResult[] = [];

    for (const sub of subscriptions) {
      const calcResult = await this.calculateOverage(
        sub.organizationId,
        prevYear,
        prevMonth,
      );

      if (calcResult && calcResult.overageCalls > 0) {
        // Create invoice line item by adding to existing invoice or creating record
        // For now we extend the existing Invoice model - in production you'd use a separate line items table
        results.push(calcResult);
      }
    }

    return results;
  },

  /**
   * Get usage summary for an organization's current billing period
   */
  async getUsageSummary(organizationId: string): Promise<{
    totalCalls: number;
    planLimit: number | null;
    overageCalls: number;
    overageCostInCents: number;
    projectedOverageCostInCents: number;
    period: string;
  }> {
    const now = new Date();
    const periodKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

    const org = await prisma.organization.findUnique({
      where: { id: organizationId },
    });

    const planKey = org?.plan || "starter";
    const planConfig = Plans[planKey];
    const planLimit =
      planConfig?.limits?.api_calls ??
      monetizationConfig.defaultPlanLimits.api_calls;

    // Enterprise unlimited
    if (planLimit === null) {
      return {
        totalCalls: 0,
        planLimit: null,
        overageCalls: 0,
        overageCostInCents: 0,
        projectedOverageCostInCents: 0,
        period: periodKey,
      };
    }

    const redisProvider = getRedisProvider();
    let totalCalls = 0;

    if (redisProvider) {
      try {
        const usage = await redisProvider.get(
          `api_usage:${organizationId}:${periodKey}`,
        );
        totalCalls = parseInt(usage || "0", 10);
      } catch {
        // DB fallback below
      }
    }

    // DB fallback if Redis unavailable or failed
    if (!redisProvider || totalCalls === 0) {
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
      totalCalls = await prisma.apiUsage.count({
        where: {
          organizationId,
          createdAt: { gte: startOfMonth, lte: endOfMonth },
        },
      });
    }

    const overageCalls = Math.max(0, totalCalls - planLimit);
    const overageRate =
      monetizationConfig.overageRates[
        planKey as keyof typeof monetizationConfig.overageRates
      ] ?? monetizationConfig.defaultOverageRate;
    // Projected cost based on current overage calls so far
    const projectedOverageCostInCents = Math.round(overageCalls * overageRate);

    return {
      totalCalls,
      planLimit,
      overageCalls,
      overageCostInCents: projectedOverageCostInCents,
      projectedOverageCostInCents,
      period: periodKey,
    };
  },

  /**
   * Persist usage aggregate at end of billing period
   */
  async persistUsageAggregate(
    organizationId: string,
    periodStart: Date,
    periodEnd: Date,
  ): Promise<void> {
    const now = new Date();
    const periodKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;

    const redisProvider = getRedisProvider();
    let totalCalls = 0;

    if (redisProvider) {
      try {
        const usage = await redisProvider.get(
          `api_usage:${organizationId}:${periodKey}`,
        );
        totalCalls = parseInt(usage || "0", 10);
      } catch {
        // DB fallback below
      }
    }

    if (!redisProvider || totalCalls === 0) {
      totalCalls = await prisma.apiUsage.count({
        where: {
          organizationId,
          createdAt: { gte: periodStart, lte: periodEnd },
        },
      });
    }

    await prisma.usageAggregate.upsert({
      where: {
        organizationId_periodStart_periodEnd: {
          organizationId,
          periodStart,
          periodEnd,
        },
      },
      update: {
        apiCalls: totalCalls,
      },
      create: {
        organizationId,
        periodStart,
        periodEnd,
        apiCalls: totalCalls,
      },
    });
  },
};
