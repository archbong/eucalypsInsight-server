import { Router } from "express";
import { analyticsController } from "../analytics.controller";
import { authenticate } from "@shared/middleware/authenticate";

const router = Router();

router.use(authenticate);

/**
 * SYSTEM ANALYTICS (PLATFORM LEVEL)
 * - cross-org insights
 * - usage trends
 * - billing intelligence
 */

router.get("/global/metrics", analyticsController.getDashboardMetrics);
router.get("/global/revenue", analyticsController.getRevenueData);

export default router;