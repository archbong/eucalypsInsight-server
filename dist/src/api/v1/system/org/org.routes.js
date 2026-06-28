"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const org_controller_1 = require("./org.controller");
const authenticate_1 = require("@shared/middleware/authenticate");
const org_middleware_1 = require("@shared/middleware/org.middleware");
const router = (0, express_1.Router)();
// All org routes require authentication
router.use(authenticate_1.authenticate);
// User's orgs
router.get("/", org_controller_1.orgController.getUserOrgs);
router.post("/", org_controller_1.orgController.createOrg);
router.post("/accept-invite", org_controller_1.orgController.acceptInvite);
// Org-specific routes (requires membership)
router.get("/:slug", org_middleware_1.loadOrg, org_controller_1.orgController.getOrg);
router.delete("/:slug", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER"), org_controller_1.orgController.deleteOrg);
router.post("/:slug/invite", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), org_controller_1.orgController.inviteMember);
router.patch("/:slug/members/:userId/role", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER"), org_controller_1.orgController.updateMemberRole);
router.delete("/:slug/members/:userId", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), org_controller_1.orgController.removeMember);
// Member listing
router.get("/:slug/members", org_middleware_1.loadOrg, org_controller_1.orgController.getMembers);
// Invitations
router.get("/:slug/invitations", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), org_controller_1.orgController.getInvitations);
router.post("/:slug/invitations/:inviteId/resend", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), org_controller_1.orgController.resendInvitation);
router.delete("/:slug/invitations/:inviteId", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), org_controller_1.orgController.cancelInvitation);
exports.default = router;
