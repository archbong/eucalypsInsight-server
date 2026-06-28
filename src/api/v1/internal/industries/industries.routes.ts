import { Router } from "express";
import { industriesController } from "./industries.controller";
import { authenticate } from "@shared/middleware/authenticate";
import { loadOrg } from "@shared/middleware/org.middleware";

const router = Router();

// Public route - list available industries
router.get("/", industriesController.listIndustries);

// Industry config (public too - used during onboarding)
router.get("/:industry", industriesController.getIndustryConfig);

// Org-specific terminology (requires auth)
router.get(
  "/:slug/terminology",
  authenticate,
  loadOrg,
  industriesController.getTerminology,
);

export default router;
