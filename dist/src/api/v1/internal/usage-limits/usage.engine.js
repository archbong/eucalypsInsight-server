"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UsageEngine = void 0;
const usage_registry_1 = require("./usage.registry");
class UsageEngine {
    static check(metric, currentUsage, org) {
        const limits = usage_registry_1.PlanUsageLimits[org.plan];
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
exports.UsageEngine = UsageEngine;
