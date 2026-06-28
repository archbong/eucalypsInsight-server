import { Request } from "express";

/**
 * Product Policy Layer
 * Centralized authorization logic for product module
 */
export const productPolicy = {
  canReadProducts(req: Request): boolean {
    return !!req.org;
  },

  canCreateProducts(req: Request): boolean {
    return ["OWNER", "ADMIN"].includes(req.member?.role ?? "");
  },

  canUpdateProducts(req: Request): boolean {
    return ["OWNER", "ADMIN"].includes(req.member?.role ?? "");
  },

  canDeleteProducts(req: Request): boolean {
    return req.member?.role === "OWNER";
  },

  canViewAnalytics(req: Request): boolean {
    return ["OWNER", "ADMIN"].includes(req.member?.role ?? "");
  },

  canManageSuppliers(req: Request): boolean {
    return ["OWNER", "ADMIN"].includes(req.member?.role ?? "");
  },

  canManageCategories(req: Request): boolean {
    return ["OWNER", "ADMIN"].includes(req.member?.role ?? "");
  },
};