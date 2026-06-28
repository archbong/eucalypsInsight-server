import { Request } from "express";

/**
 * Platform-level policy (NOT org-based)
 */
export const systemPolicy = {
  canViewSystemAnalytics(req: Request): boolean {
    // You DO NOT use req.auth.role unless you embed it in JWT
    // Better: check from DB or a platform admin table later

    return req.auth?.userId === process.env.PLATFORM_ADMIN_ID;
  },

  isPlatformAdmin(req: Request): boolean {
    return req.auth?.userId === process.env.PLATFORM_ADMIN_ID;
  },
};