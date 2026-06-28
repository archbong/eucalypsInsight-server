"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.systemPolicy = void 0;
/**
 * Platform-level policy (NOT org-based)
 */
exports.systemPolicy = {
    canViewSystemAnalytics(req) {
        // You DO NOT use req.auth.role unless you embed it in JWT
        // Better: check from DB or a platform admin table later
        return req.auth?.userId === process.env.PLATFORM_ADMIN_ID;
    },
    isPlatformAdmin(req) {
        return req.auth?.userId === process.env.PLATFORM_ADMIN_ID;
    },
};
