"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.monetizationConfig = void 0;
exports.monetizationConfig = {
    // Default plan limits (fallback if plan config not found)
    defaultPlanLimits: {
        api_calls: 10000,
    },
    // Default overage rate per API call (in cents)
    defaultOverageRate: 0.1, // $0.001 per call = 0.1 cent
    // Overage rates per plan (in cents per API call)
    overageRates: {
        starter: 0.2, // $0.002 per overage call
        growth: 0.1, // $0.001 per overage call
        enterprise: 0.05, // $0.0005 per overage call
    },
    // Hard limit mode: if true, block requests exceeding quota
    hardLimitMode: process.env.HARD_LIMIT_MODE === "true",
    // Redis key TTL for usage counters (in seconds) - keeps data for 35 days
    usageTtl: 60 * 60 * 24 * 35,
    // Period for rate limit calculation
    rateLimitWindowMs: 3600000, // 1 hour for header calculation
};
