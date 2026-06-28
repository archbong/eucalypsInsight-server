"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.analyticsPolicy = void 0;
exports.analyticsPolicy = {
    canViewPublicAnalytics(req) {
        // public API key users
        return !!req.org;
    },
    canViewInternalAnalytics(req) {
        // authenticated org members only
        return !!req.auth && !!req.member;
    },
    canViewSystemAnalytics(req) {
        // Platform admin check via SYSTEM_ADMIN_EMAILS env (matches requireSystemAdmin)
        if (!req.auth?.email)
            return false;
        const systemAdminEmails = (process.env.SYSTEM_ADMIN_EMAILS || "")
            .split(",")
            .map((e) => e.trim().toLowerCase())
            .filter(Boolean);
        return systemAdminEmails.includes(req.auth.email.toLowerCase());
    },
    assertOrgContext(req) {
        if (!req.org?.id) {
            throw new Error("Organization context required");
        }
    },
};
