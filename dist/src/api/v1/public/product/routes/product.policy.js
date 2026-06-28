"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.productPolicy = void 0;
/**
 * Product Policy Layer
 * Centralized authorization logic for product module
 */
exports.productPolicy = {
    canReadProducts(req) {
        return !!req.org;
    },
    canCreateProducts(req) {
        return ["OWNER", "ADMIN"].includes(req.member?.role ?? "");
    },
    canUpdateProducts(req) {
        return ["OWNER", "ADMIN"].includes(req.member?.role ?? "");
    },
    canDeleteProducts(req) {
        return req.member?.role === "OWNER";
    },
    canViewAnalytics(req) {
        return ["OWNER", "ADMIN"].includes(req.member?.role ?? "");
    },
    canManageSuppliers(req) {
        return ["OWNER", "ADMIN"].includes(req.member?.role ?? "");
    },
    canManageCategories(req) {
        return ["OWNER", "ADMIN"].includes(req.member?.role ?? "");
    },
};
