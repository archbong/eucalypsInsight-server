import { Router } from "express";
import { authenticate } from "@shared/middleware/authenticate";
import { loadOrgWithMembership, requireRole } from "@shared/middleware/org.middleware";
import { auditController } from "../audit/audit.controller";

const router = Router();
router.use(authenticate);

router.post("/:slug/export", loadOrgWithMembership, requireRole("OWNER", "ADMIN"), auditController.exportLogs);

export default router;
