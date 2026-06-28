import { Router } from "express";
import { authenticate } from "@shared/middleware/authenticate";
import {
  loadOrg,
  loadOrgWithMembership,
  requireRole,
} from "@shared/middleware/org.middleware";
import { contactController } from "../contact.controller";

const router = Router();

router.use(authenticate);

router.post("/org/:slug/contacts", loadOrg, contactController.createContact);

router.get("/org/:slug/contacts", loadOrg, contactController.getContacts);

router.get(
  "/org/:slug/contacts/:contactId",
  loadOrg,
  contactController.getContact,
);

router.delete(
  "/org/:slug/contacts/:contactId",
  loadOrgWithMembership,
  requireRole("ADMIN", "OWNER"),
  contactController.deleteContact,
);

router.get(
  "/org/:slug/contacts/stats",
  loadOrg,
  contactController.getContactStats,
);

export default router;
