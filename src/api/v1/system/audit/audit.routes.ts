import { Router } from "express";
import { auditController } from "./audit.controller";
import { authenticate } from "@shared/middleware/authenticate";
import {
  loadOrgWithMembership,
  requireRole,
} from "@shared/middleware/org.middleware";

const router = Router();

router.use(authenticate);

router.get(
  "/:slug/logs",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  auditController.getOrgLogs,
);
router.get(
  "/:slug/logs/:id",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  auditController.getLog,
);
router.post(
  "/:slug/export",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  auditController.exportLogs,
);

export default router;
