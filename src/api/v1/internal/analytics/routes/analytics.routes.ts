import { Router } from "express";

import publicAnalyticsRoutes from "./public.analytics.routes";
import systemAnalyticsRoutes from "./system.analytics.routes";
import internalAnalyticsRoutes from "./internal.analytics.routes";

const router = Router();

/**
 * Module entry point
 * Mounts all analytics route groups
 */

// Public analytics (API key or limited access)
router.use("/public", publicAnalyticsRoutes);

// Internal (JWT + org context)
router.use("/internal", internalAnalyticsRoutes);

// System-level (platform admin only)
router.use("/system", systemAnalyticsRoutes);

export default router;