import { Router } from "express";
import { authenticate } from "@shared/middleware/authenticate";
import {
  loadOrgWithMembership,
  requireRole,
} from "@shared/middleware/org.middleware";
import { apiKeyController } from "./api-keys.controller";

const router = Router();

router.use(authenticate);

router.get(
  "/:slug",
  loadOrgWithMembership,
  requireRole("OWNER"),
  apiKeyController.listKeys,
);
router.post(
  "/:slug",
  loadOrgWithMembership,
  requireRole("OWNER"),
  apiKeyController.createKey,
);
router.delete(
  "/:slug/:keyId",
  loadOrgWithMembership,
  requireRole("OWNER"),
  apiKeyController.revokeKey,
);

export default router;
