"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const compliance_controller_1 = require("./compliance.controller");
const authenticate_1 = require("@shared/middleware/authenticate");
const org_middleware_1 = require("@shared/middleware/org.middleware");
const router = (0, express_1.Router)();
// User-level compliance routes (no org context needed)
router.get("/me/export", authenticate_1.authenticate, compliance_controller_1.complianceController.exportUserData);
router.delete("/me", authenticate_1.authenticate, compliance_controller_1.complianceController.deleteAccount);
router.get("/me/consent", authenticate_1.authenticate, compliance_controller_1.complianceController.getConsentStatus);
router.patch("/me/consent", authenticate_1.authenticate, compliance_controller_1.complianceController.updateConsent);
// Org-level compliance routes
router.get("/:slug/audit/export", authenticate_1.authenticate, org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), compliance_controller_1.complianceController.exportAuditLogs);
router.post("/:slug/export", authenticate_1.authenticate, org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER"), compliance_controller_1.complianceController.exportOrganizationData);
exports.default = router;
