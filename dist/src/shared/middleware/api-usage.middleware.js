"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.apiUsageTracker = apiUsageTracker;
const redis_1 = require("@lib/redis");
const prisma_1 = require("@lib/prisma");
const plan_registry_1 = require("@v1/internal/plans/plan.registry");
const monetization_config_1 = require("@shared/config/monetization.config");
const crypto_1 = require("crypto");
const logger_1 = __importDefault(require("@lib/logger"));
function apiUsageTracker(req, res, next) {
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
    const requestId = req.requestId || (0, crypto_1.randomUUID)();
    req.requestId = requestId;
    const start = Date.now();
    res.on("finish", () => {
        const responseTimeMs = Date.now() - start;
        recordUsageAsync(req, res, responseTimeMs, requestId);
    });
    next();
}
async function recordUsageAsync(req, res, responseTimeMs, requestId) {
    try {
        const organizationId = getOrganizationId(req);
        const apiKeyId = getApiKeyId(req);
        if (!organizationId)
            return;
        const redisProvider = (0, redis_1.getRedisProvider)();
        // Fallback: if Redis is unavailable, just persist to DB and set headers from DB-derived data
        if (!redisProvider) {
            await recordUsageDbOnly(req, res, responseTimeMs, organizationId, apiKeyId);
            return;
        }
        // Idempotency guard: skip if this request was already recorded
        const dedupKey = `request:${requestId}`;
        const alreadyRecorded = await redisProvider.setnx(dedupKey, "1");
        if (alreadyRecorded === 0) {
            return; // Already processed this request
        }
        // Set short TTL on dedup key (24h — enough for billing reconciliation)
        redisProvider.expire(dedupKey, 86400).catch(() => { });
        const now = new Date();
        const periodKey = getPeriodKey(now);
        // Redis counter (primary usage tracking)
        const usageKey = `api_usage:${organizationId}:${periodKey}`;
        const totalCalls = await redisProvider.incr(usageKey);
        // Set TTL on first creation (35 days)
        if (totalCalls === 1) {
            redisProvider
                .expire(usageKey, monetization_config_1.monetizationConfig.usageTtl)
                .catch(() => { });
        }
        // Get plan info
        const planKey = getPlanKey(req);
        const planConfig = plan_registry_1.Plans[planKey] || plan_registry_1.Plans.starter;
        const planLimit = planConfig?.limits?.api_calls ??
            monetization_config_1.monetizationConfig.defaultPlanLimits.api_calls;
        // Calculate remaining (enterprise = unlimited)
        let remaining;
        let overageCount = 0;
        if (planLimit === null) {
            // Enterprise: unlimited, no overage
            remaining = -1; // Indicates unlimited
        }
        else {
            remaining = Math.max(0, planLimit - totalCalls);
            // Overage tracking
            if (totalCalls > planLimit) {
                const overageKey = `api_overage:${organizationId}:${periodKey}`;
                overageCount = await redisProvider.incr(overageKey);
                if (overageCount === 1) {
                    redisProvider
                        .expire(overageKey, monetization_config_1.monetizationConfig.usageTtl)
                        .catch(() => { });
                }
            }
        }
        // Set rate limit headers on response (if response not yet sent)
        if (!res.headersSent) {
            res.setHeader("X-RateLimit-Limit", String(planLimit === null ? "∞" : planLimit));
            res.setHeader("X-RateLimit-Remaining", String(planLimit === null ? "∞" : remaining));
            res.setHeader("X-RateLimit-Used", String(totalCalls));
            res.setHeader("X-RateLimit-Overage", String(planLimit === null ? 0 : Math.max(0, totalCalls - planLimit)));
            res.setHeader("X-RateLimit-Reset", String(Math.ceil(getEndOfMonth(now).getTime() / 1000)));
        }
        // Async DB write (fire-and-forget, don't await)
        if (apiKeyId) {
            prisma_1.prisma.apiUsage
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
                .catch((err) => {
                logger_1.default.error({ err }, "[ApiUsage] Failed to persist usage record");
            });
        }
    }
    catch (err) {
        // Silently fail - never crash the request for metering
        const message = err instanceof Error ? err.message : String(err);
        logger_1.default.error({ err: message }, "[ApiUsage] Tracking error");
    }
}
/**
 * DB-only fallback when Redis is unavailable.
 * Sets rate limit headers from DB-derived counts.
 */
async function recordUsageDbOnly(req, res, responseTimeMs, organizationId, apiKeyId) {
    try {
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        const totalCalls = await prisma_1.prisma.apiUsage.count({
            where: {
                organizationId,
                createdAt: { gte: startOfMonth },
            },
        });
        const planKey = getPlanKey(req);
        const planConfig = plan_registry_1.Plans[planKey] || plan_registry_1.Plans.starter;
        const planLimit = planConfig?.limits?.api_calls ??
            monetization_config_1.monetizationConfig.defaultPlanLimits.api_calls;
        let remaining;
        if (planLimit === null) {
            remaining = -1;
        }
        else {
            remaining = Math.max(0, planLimit - totalCalls);
        }
        if (!res.headersSent) {
            res.setHeader("X-RateLimit-Limit", String(planLimit === null ? "∞" : planLimit));
            res.setHeader("X-RateLimit-Remaining", String(planLimit === null ? "∞" : remaining));
            res.setHeader("X-RateLimit-Used", String(totalCalls));
            res.setHeader("X-RateLimit-Overage", String(planLimit === null ? 0 : Math.max(0, totalCalls - planLimit)));
            res.setHeader("X-RateLimit-Reset", String(Math.ceil(getEndOfMonth(now).getTime() / 1000)));
        }
        if (apiKeyId) {
            prisma_1.prisma.apiUsage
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
                .catch((err) => {
                logger_1.default.error({ err }, "[ApiUsage] Failed to persist usage record (DB fallback)");
            });
        }
    }
    catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        logger_1.default.error({ err: message }, "[ApiUsage] DB-only tracking error");
    }
}
function getOrganizationId(req) {
    return req.org?.id || req.auth?.organizationId || null;
}
function getApiKeyId(req) {
    return req.apiKeyId || null;
}
function getPlanKey(req) {
    // Try multiple sources for plan info
    if (req.org?.plan)
        return req.org.plan;
    if (req.apiKey?.plan)
        return req.apiKey.plan;
    return "starter";
}
function getPeriodKey(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    return `${year}-${month}`;
}
function getEndOfMonth(date) {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
}
