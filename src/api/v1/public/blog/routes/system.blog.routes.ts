import { Router } from "express";
import { authenticate } from "@shared/middleware/authenticate";
import { requireSystemAdmin } from "@shared/middleware/org.middleware";
import { blogController } from "../blog.controller";

const router = Router();

/**
 * =========================
 * System Blog Analytics
 * =========================
 * - Platform-level access only
 * - Requires authentication + system admin privileges
 */

router.use(authenticate);
router.use(requireSystemAdmin);

router.get("/stats", blogController.getBlogStats);

export default router;
