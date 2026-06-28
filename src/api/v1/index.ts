// src/api/v1/index.ts  — registers all v1 domain routes
import { Router } from "express";
import authRoutes from "@v1/system/auth/auth.routes";
import orgRoutes from "@v1/system/org/org.routes";
import auditRoutes from "@v1/system/audit/audit.routes";
import billingRoutes from "@v1/system/billing/billing.routes";
import { requireApiQuota } from "@shared/middleware/api-quota.middleware";
import { apiUsageTracker } from "@shared/middleware/api-usage.middleware";

import warehouseRoutes from "@v1/internal/warehouse/warehouse.routes";
import inventoryRoutes from "@v1/internal/inventory/routes/internal.inventory.routes";
import internalSaleRoutes from "@v1/internal/sale/routes/internal.sale.routes";
import publicSaleRoutes from "@v1/internal/sale/routes/public.sale.routes";

import internalCustomerRoutes from "@v1/internal/customer/routes/internal.customer.routes";
import internalDeliveryRoutes from "@v1/internal/delivery/routes/internal.delivery.routes";
import publicProductRoutes from "@v1/public/product/routes/public.product.routes";
import internalProductRoutes from "@v1/public/product/routes/internal.product.routes";
import systemProductRoutes from "@v1/public/product/routes/system.product.routes";
import notificationRoutes from "@v1/system/notification/notification.routes";
import internalAnalyticsRoutes from "@v1/internal/analytics/routes/internal.analytics.routes";
import publicContactRoutes from "./public/contact/routes/public.contact.routes";
import internalContactRoutes from "./public/contact/routes/internal.contact.routes";
import publicBlogRoutes from "./public/blog/routes/public.blog.routes";
import internalBlogRoutes from "./public/blog/routes/internal.blog.routes";
import systemBlogRoutes from "./public/blog/routes/system.blog.routes";
import complianceRoutes from "@v1/system/compliance/compliance.routes";
import industriesRoutes from "@v1/internal/industries/industries.routes";
import apiKeyRoutes from "@v1/internal/api-keys/api-keys.routes";
import ngoInternalRoutes from "@v1/internal/ngo/ngo.routes";
import ngoPublicRoutes from "@v1/public/ngo/ngo.routes";
import publicOrgRoutes from "@v1/public/org/public-org.routes";
import customerAuthRoutes from "@v1/public/customer/customer-auth.routes";
import reportsRoutes from "@v1/system/reports/reports.routes";
import paymentRoutes from "@v1/system/payments/payment.routes";
import publicInvoiceRoutes from "@v1/internal/invoice/routes/public.invoice.routes";
import internalInvoiceRoutes from "@v1/internal/invoice/routes/internal.invoice.routes";
import publicEventRoutes from "@v1/public/event/event.routes";
import newsletterRoutes from "@v1/public/newsletter/newsletter.routes";
import entitlementsRoutes from "@v1/internal/entitlements/entitlements.routes";

const v1Router = Router();

const internalRouter = Router();
const publicRouter = Router();
const systemRouter = Router();

// ── System Routes ──────────────────────────────────────────
systemRouter.use("/auth", authRoutes);
systemRouter.use("/orgs", orgRoutes);
systemRouter.use("/audit", auditRoutes);
systemRouter.use("/billing", billingRoutes);
systemRouter.use("/notifications", notificationRoutes);
systemRouter.use("/blog", systemBlogRoutes);
systemRouter.use("/products", systemProductRoutes);
systemRouter.use("/compliance", complianceRoutes);
systemRouter.use("/reports", reportsRoutes);
systemRouter.use("/payments", paymentRoutes);

// ── Public Routes ──────────────────────────────────────────
publicRouter.use("/blog", publicBlogRoutes);
publicRouter.use("/products", publicProductRoutes);
publicRouter.use("/contact", publicContactRoutes);
publicRouter.use("/ngo", ngoPublicRoutes);
publicRouter.use("/org", publicOrgRoutes);
publicRouter.use("/invoice", publicInvoiceRoutes);
publicRouter.use("/sales", publicSaleRoutes);
publicRouter.use("/customers", customerAuthRoutes);
publicRouter.use("/events", publicEventRoutes);
publicRouter.use("/newsletter", newsletterRoutes);

// ── Internal Routes (quota-enforced) ───────────────────────
internalRouter.use(requireApiQuota);
internalRouter.use("/blog", internalBlogRoutes);
internalRouter.use("/products", internalProductRoutes);
internalRouter.use("/warehouse", warehouseRoutes);
internalRouter.use("/inventory", inventoryRoutes);
internalRouter.use("/customers", internalCustomerRoutes);
internalRouter.use("/sales", internalSaleRoutes);
internalRouter.use("/deliveries", internalDeliveryRoutes);
internalRouter.use("/analytics", internalAnalyticsRoutes);
internalRouter.use("/contact", internalContactRoutes);
internalRouter.use("/industries", industriesRoutes);
internalRouter.use("/api-keys", apiKeyRoutes);
internalRouter.use("/ngo", ngoInternalRoutes);
internalRouter.use("/invoice", internalInvoiceRoutes);
internalRouter.use("/entitlements", entitlementsRoutes);

v1Router.use("/internal", internalRouter);
v1Router.use("/public", publicRouter);
v1Router.use("/system", systemRouter);

// ── API Usage Tracking (global, after auth context is resolved) ──
v1Router.use(apiUsageTracker);

export default v1Router;
