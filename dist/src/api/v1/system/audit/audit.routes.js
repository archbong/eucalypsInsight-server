"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const audit_controller_1 = require("./audit.controller");
const authenticate_1 = require("@shared/middleware/authenticate");
const org_middleware_1 = require("@shared/middleware/org.middleware");
const router = (0, express_1.Router)();
router.use(authenticate_1.authenticate);
// All audit routes are scoped to an org — ADMIN and OWNER only
router.get("/:slug/logs", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), audit_controller_1.auditController.getOrgLogs);
router.get("/:slug/logs/:id", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), audit_controller_1.auditController.getLog);
exports.default = router;
