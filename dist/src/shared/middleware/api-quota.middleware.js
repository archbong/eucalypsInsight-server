"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireApiQuota = requireApiQuota;
const redis_1 = require("@lib/redis");
const prisma_1 = require("@lib/prisma");
const plan_registry_1 = require("@v1/internal/plans/plan.registry");
const monetization_config_1 = require("@shared/config/monetization.config");
const crypto_1 = require("crypto");
const logger_1 = __importDefault(require("@lib/logger"));
function requireApiQuota(req, res, next) {
    // Skip quota check if no organization context (e.g., public unauthenticated routes)
    const organizationId = req.org?.id || req.auth?.organizationId;
    if (!organizationId) {
        return next();
    }
    // Attach request ID for tracing if not already set
    if (!req.requestId) {
        req.requestId = (0, crypto_1.randomUUID)();
    }
    checkQuota(req)
        .then((result) => {
        req.isOverage = result.isOverage;
        req.planLimit = result.planLimit;
        req.currentUsage = result.currentUsage;
        if (result.isOverage && monetization_config_1.monetizationConfig.hardLimitMode) {
            res.status(429).json({
                success: false,
                message: "API quota exceeded. Please upgrade your plan or wait for the next billing period.",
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
        logger_1.default.error({ err }, "[requireApiQuota] Error");
        next();
    });
}
async function checkQuota(req) {
    const organizationId = req.org?.id || req.auth?.organizationId;
    if (!organizationId) {
        return { isOverage: false, planLimit: Infinity, currentUsage: 0 };
    }
    const planKey = getPlanKey(req);
    const planConfig = plan_registry_1.Plans[planKey];
    const planLimit = planConfig?.limits?.api_calls ??
        monetization_config_1.monetizationConfig.defaultPlanLimits.api_calls;
    // Enterprise has no limit
    if (planLimit === null) {
        return { isOverage: false, planLimit: null, currentUsage: 0 };
    }
    const now = new Date();
    const periodKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    const redisProvider = (0, redis_1.getRedisProvider)();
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
        }
        catch {
            // Redis failed, fall through to DB
        }
    }
    // FALLBACK: DB aggregate query
    try {
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
        const usageCount = await prisma_1.prisma.apiUsage.count({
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
    }
    catch {
        // Complete failure - allow the request through
        return { isOverage: false, planLimit, currentUsage: 0 };
    }
}
function getPlanKey(req) {
    if (req.org?.plan)
        return req.org.plan;
    if (req.apiKey?.plan)
        return req.apiKey.plan;
    return "starter";
}
