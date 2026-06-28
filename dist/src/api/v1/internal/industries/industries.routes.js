"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const industries_controller_1 = require("./industries.controller");
const authenticate_1 = require("@shared/middleware/authenticate");
const org_middleware_1 = require("@shared/middleware/org.middleware");
const router = (0, express_1.Router)();
// Public route - list available industries
router.get("/", industries_controller_1.industriesController.listIndustries);
// Industry config (public too - used during onboarding)
router.get("/:industry", industries_controller_1.industriesController.getIndustryConfig);
// Org-specific terminology (requires auth)
router.get("/:slug/terminology", authenticate_1.authenticate, org_middleware_1.loadOrg, industries_controller_1.industriesController.getTerminology);
exports.default = router;
