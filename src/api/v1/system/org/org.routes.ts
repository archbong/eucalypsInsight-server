import { Router } from "express";
import { orgController } from "./org.controller";
import { authenticate } from "@shared/middleware/authenticate";
import {
  loadOrg,
  loadOrgWithMembership,
  requireRole,
} from "@shared/middleware/org.middleware";

const router = Router();

// All org routes require authentication
router.use(authenticate);

// User's orgs
router.get("/", orgController.getUserOrgs);
router.post("/", orgController.createOrg);
router.post("/accept-invite", orgController.acceptInvite);

// Org-specific routes (requires membership)
router.get("/:slug", loadOrg, orgController.getOrg);
router.delete(
  "/:slug",
  loadOrgWithMembership,
  requireRole("OWNER"),
  orgController.deleteOrg,
);
router.post(
  "/:slug/invite",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  orgController.inviteMember,
);
router.patch(
  "/:slug/members/:userId/role",
  loadOrgWithMembership,
  requireRole("OWNER"),
  orgController.updateMemberRole,
);
router.delete(
  "/:slug/members/:userId",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  orgController.removeMember,
);

// Member listing
router.get("/:slug/members", loadOrg, orgController.getMembers);

// Add member directly (creates user account if needed)
router.post(
  "/:slug/members",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  orgController.addMember,
);

// Invitations
router.get(
  "/:slug/invitations",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  orgController.getInvitations,
);
router.post(
  "/:slug/invitations/:inviteId/resend",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  orgController.resendInvitation,
);
router.delete(
  "/:slug/invitations/:inviteId",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  orgController.cancelInvitation,
);

export default router;
