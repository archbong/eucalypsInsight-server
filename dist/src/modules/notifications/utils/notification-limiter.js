"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.resetRateLimiters = exports.checkDuplicateNotification = exports.checkOrgEmailLimit = void 0;
// src/modules/notifications/utils/notification-limiter.ts
const logger_1 = __importDefault(require("@lib/logger"));
const orgLimits = new Map();
const DEFAULT_MAX_EMAILS_PER_HOUR = 50;
/**
 * Check and enforce per-organization email rate limits
 */
const checkOrgEmailLimit = (organizationId) => {
    const maxEmailsPerHour = Number(process.env.MAX_EMAILS_PER_HOUR) || DEFAULT_MAX_EMAILS_PER_HOUR;
    const now = Date.now();
    const windowMs = 60 * 60 * 1000; // 1 hour
    const current = orgLimits.get(organizationId);
    // Reset if window expired
    if (!current || (now - current.windowStart) > windowMs) {
        orgLimits.set(organizationId, {
            emailCount: 1,
            windowStart: now,
        });
        return true;
    }
    // Check limit
    if (current.emailCount >= maxEmailsPerHour) {
        logger_1.default.warn({
            type: "notification_rate_limit_exceeded",
            organizationId,
            emailCount: current.emailCount,
            maxEmailsPerHour,
        }, `Organization ${organizationId} exceeded email rate limit`);
        return false;
    }
    // Increment
    current.emailCount++;
    return true;
};
exports.checkOrgEmailLimit = checkOrgEmailLimit;
/**
 * Deduplication throttle - prevent duplicate notifications within a short window
 */
const recentNotifications = new Map();
const DEDUP_WINDOW_MS = 60 * 1000; // 60 seconds
const checkDuplicateNotification = (key) => {
    const now = Date.now();
    const lastSent = recentNotifications.get(key);
    if (lastSent && (now - lastSent) < DEDUP_WINDOW_MS) {
        logger_1.default.warn({
            type: "notification_dedup_throttled",
            key,
            lastSent: new Date(lastSent).toISOString(),
        }, `Duplicate notification throttled: ${key}`);
        return false;
    }
    recentNotifications.set(key, now);
    // Cleanup old entries periodically (every 100 writes)
    if (recentNotifications.size > 1000) {
        const cutoff = now - DEDUP_WINDOW_MS;
        for (const [k, v] of recentNotifications) {
            if (v < cutoff)
                recentNotifications.delete(k);
        }
    }
    return true;
};
exports.checkDuplicateNotification = checkDuplicateNotification;
/**
 * Reset rate limiters (useful for testing)
 */
const resetRateLimiters = () => {
    orgLimits.clear();
    recentNotifications.clear();
};
exports.resetRateLimiters = resetRateLimiters;
