import { Router } from "express";
import { resolveApiKey } from "@shared/middleware/apiKey.middleware";
import { ngoController } from "../../internal/ngo/ngo.controller";
import { ngoStatsController } from "./ngo-stats.controller";

const router = Router();

// Stats endpoint — must be before /:type wildcard
router.get("/stats", resolveApiKey, ngoStatsController.getStats);

// Public NGO content (API key auth — read-only for website consumption)
router.get("/:type", resolveApiKey, ngoController.list);
router.get("/:type/:slug", resolveApiKey, ngoController.get);

export default router;
