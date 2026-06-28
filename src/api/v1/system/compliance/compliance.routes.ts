import { Router } from "express";
import { complianceController } from "./compliance.controller";
import { authenticate } from "@shared/middleware/authenticate";
import {
  loadOrg,
  loadOrgWithMembership,
  requireRole,
} from "@shared/middleware/org.middleware";

const router = Router();

// User-level compliance routes (no org context needed)
router.get("/me/export", authenticate, complianceController.exportUserData);
router.delete("/me", authenticate, complianceController.deleteAccount);
router.get("/me/consent", authenticate, complianceController.getConsentStatus);
router.patch("/me/consent", authenticate, complianceController.updateConsent);

// Org-level compliance routes
router.get(
  "/:slug/audit/export",
  authenticate,
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  complianceController.exportAuditLogs,
);
router.post(
  "/:slug/export",
  authenticate,
  loadOrgWithMembership,
  requireRole("OWNER"),
  complianceController.exportOrganizationData,
);

export default router;
