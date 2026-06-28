import { PlanUsageLimits } from "./usage.registry";
import { UsageMetric } from "./usage.types";

type OrgContext = {
  plan: string;
};

export class UsageEngine {
  static check(
    metric: UsageMetric,
    currentUsage: number,
    org: OrgContext
  ): { allowed: boolean; limit?: number; reason?: string } {
    
    const limits =
      PlanUsageLimits[org.plan as keyof typeof PlanUsageLimits];

    const limit = limits?.[metric];

    // unlimited case
    if (limit === null || limit === undefined) {
      return { allowed: true };
    }

    if (currentUsage >= limit) {
      return {
        allowed: false,
        limit,
        reason: `${metric} limit reached (${currentUsage}/${limit})`
      };
    }

    return { allowed: true, limit };
  }
}