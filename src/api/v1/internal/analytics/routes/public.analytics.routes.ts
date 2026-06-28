import { Router } from "express";
import { analyticsController } from "../analytics.controller";
import { resolveApiKey } from "@shared/middleware/apiKey.middleware";

const router = Router();

router.use(resolveApiKey);

/**
 * PUBLIC ANALYTICS (safe exposure only)
 */
router.get("/metrics", analyticsController.getDashboardMetrics);
router.get("/revenue", analyticsController.getRevenueData);
router.get("/customers/acquisition", analyticsController.getCustomerAcquisition);

export default router;