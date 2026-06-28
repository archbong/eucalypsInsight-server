import { Router } from "express";
import { authenticate } from "@shared/middleware/authenticate";
import { loadOrg } from "@shared/middleware/org.middleware";
import { attachMembership } from "@shared/middleware/org.middleware";
import { entitlementsController } from "./entitlements.controller";

const router = Router();

router.get(
  "/:slug/entitlements",
  authenticate,
  ...loadOrg,
  attachMembership,
  entitlementsController.getEntitlements,
);

export default router;
