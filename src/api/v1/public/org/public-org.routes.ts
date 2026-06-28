import { Router } from "express";
import { resolveApiKey } from "@shared/middleware/apiKey.middleware";
import { publicOrgController } from "./public-org.controller";

const router = Router();

// Static routes MUST come before wildcard :slug routes
router.get("/payment-config", resolveApiKey, publicOrgController.getPaymentConfig);

// Public org profile (no auth required — for contact/about pages)
router.get("/:slug", publicOrgController.getProfile);

// Currency conversion based on org country
router.get("/:slug/currency", publicOrgController.convertCurrency);

export default router;
