"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
// src/api/v1/index.ts  — registers all v1 domain routes
const express_1 = require("express");
const auth_routes_1 = __importDefault(require("@v1/system/auth/auth.routes"));
const org_routes_1 = __importDefault(require("@v1/system/org/org.routes"));
const audit_routes_1 = __importDefault(require("@v1/system/audit/audit.routes"));
const billing_routes_1 = __importDefault(require("@v1/system/billing/billing.routes"));
const api_quota_middleware_1 = require("@shared/middleware/api-quota.middleware");
const api_usage_middleware_1 = require("@shared/middleware/api-usage.middleware");
const warehouse_routes_1 = __importDefault(require("@v1/internal/warehouse/warehouse.routes"));
const internal_inventory_routes_1 = __importDefault(require("@v1/internal/inventory/routes/internal.inventory.routes"));
const internal_sale_routes_1 = __importDefault(require("@v1/internal/sale/routes/internal.sale.routes"));
const internal_customer_routes_1 = __importDefault(require("@v1/internal/customer/routes/internal.customer.routes"));
const internal_delivery_routes_1 = __importDefault(require("@v1/internal/delivery/routes/internal.delivery.routes"));
const public_product_routes_1 = __importDefault(require("@v1/public/product/routes/public.product.routes"));
const internal_product_routes_1 = __importDefault(require("@v1/public/product/routes/internal.product.routes"));
const system_product_routes_1 = __importDefault(require("@v1/public/product/routes/system.product.routes"));
const notification_routes_1 = __importDefault(require("@v1/system/notification/notification.routes"));
const internal_analytics_routes_1 = __importDefault(require("@v1/internal/analytics/routes/internal.analytics.routes"));
const public_contact_routes_1 = __importDefault(require("./public/contact/routes/public.contact.routes"));
const internal_contact_routes_1 = __importDefault(require("./public/contact/routes/internal.contact.routes"));
const public_blog_routes_1 = __importDefault(require("./public/blog/routes/public.blog.routes"));
const internal_blog_routes_1 = __importDefault(require("./public/blog/routes/internal.blog.routes"));
const system_blog_routes_1 = __importDefault(require("./public/blog/routes/system.blog.routes"));
const compliance_routes_1 = __importDefault(require("@v1/system/compliance/compliance.routes"));
const industries_routes_1 = __importDefault(require("@v1/internal/industries/industries.routes"));
const v1Router = (0, express_1.Router)();
const internalRouter = (0, express_1.Router)();
const publicRouter = (0, express_1.Router)();
const systemRouter = (0, express_1.Router)();
// ── System Routes ──────────────────────────────────────────
systemRouter.use("/auth", auth_routes_1.default);
systemRouter.use("/orgs", org_routes_1.default);
systemRouter.use("/audit", audit_routes_1.default);
systemRouter.use("/billing", billing_routes_1.default);
systemRouter.use("/notifications", notification_routes_1.default);
systemRouter.use("/blog", system_blog_routes_1.default);
systemRouter.use("/products", system_product_routes_1.default);
systemRouter.use("/compliance", compliance_routes_1.default);
// ── Public Routes ──────────────────────────────────────────
publicRouter.use("/blog", public_blog_routes_1.default);
publicRouter.use("/products", public_product_routes_1.default);
publicRouter.use("/contact", public_contact_routes_1.default);
// ── Internal Routes (quota-enforced) ───────────────────────
internalRouter.use(api_quota_middleware_1.requireApiQuota);
internalRouter.use("/blog", internal_blog_routes_1.default);
internalRouter.use("/products", internal_product_routes_1.default);
internalRouter.use("/warehouses", warehouse_routes_1.default);
internalRouter.use("/inventory", internal_inventory_routes_1.default);
internalRouter.use("/customers", internal_customer_routes_1.default);
internalRouter.use("/sales", internal_sale_routes_1.default);
internalRouter.use("/deliveries", internal_delivery_routes_1.default);
internalRouter.use("/analytics", internal_analytics_routes_1.default);
internalRouter.use("/contact", internal_contact_routes_1.default);
internalRouter.use("/industries", industries_routes_1.default);
v1Router.use("/internal", internalRouter);
v1Router.use("/public", publicRouter);
v1Router.use("/system", systemRouter);
// ── API Usage Tracking (global, after auth context is resolved) ──
v1Router.use(api_usage_middleware_1.apiUsageTracker);
exports.default = v1Router;
