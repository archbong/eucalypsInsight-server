import { Router } from "express";
import { authenticate } from "@shared/middleware/authenticate";
import { loadOrgWithMembership, requireRole } from "@shared/middleware/org.middleware";
import { ngoController } from "./ngo.controller";

const router = Router();
router.use(authenticate);

// Internal NGO content management (OWNER/ADMIN)
router.get("/:slug/:type", loadOrgWithMembership, requireRole("OWNER", "ADMIN"), ngoController.list);
router.get("/:slug/:type/:contentSlug", loadOrgWithMembership, requireRole("OWNER", "ADMIN"), ngoController.get);
router.post("/:slug/:type", loadOrgWithMembership, requireRole("OWNER", "ADMIN"), ngoController.upsert);
router.delete("/:slug/:type/:contentSlug", loadOrgWithMembership, requireRole("OWNER", "ADMIN"), ngoController.delete);

export default router;
