import { Request } from "express";

export const analyticsPolicy = {
  canViewPublicAnalytics(req: Request) {
    // public API key users
    return !!req.org;
  },

  canViewInternalAnalytics(req: Request) {
    // authenticated org members only
    return !!req.auth && !!req.member;
  },

  canViewSystemAnalytics(req: Request) {
    // Platform admin check via SYSTEM_ADMIN_EMAILS env (matches requireSystemAdmin)
    if (!req.auth?.email) return false;
    const systemAdminEmails = (process.env.SYSTEM_ADMIN_EMAILS || "")
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean);
    return systemAdminEmails.includes(req.auth.email.toLowerCase());
  },

  assertOrgContext(req: Request) {
    if (!req.org?.id) {
      throw new Error("Organization context required");
    }
  },
};
