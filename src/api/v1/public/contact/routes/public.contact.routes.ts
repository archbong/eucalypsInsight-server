import { Router } from "express";
import { resolveApiKey } from "@shared/middleware/apiKey.middleware";
import { contactController } from "../contact.controller";

const router = Router();

router.post(
  "/",
  resolveApiKey,
  contactController.createContact
);

router.get(
  "/",
  resolveApiKey,
  contactController.getContacts
);

router.get(
  "/stats",
  resolveApiKey,
  contactController.getContactStats
);

export default router;