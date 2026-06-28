import { Router } from "express";
import { authenticate } from "@shared/middleware/authenticate";
import { loadOrg, requireRole } from "@shared/middleware/org.middleware";
import { notificationController } from "../notification.controller";

const router = Router();

router.use(authenticate);
router.use(loadOrg);
router.use(requireRole("OWNER", "ADMIN"));

// System-level notification creation
router.post("/", notificationController.createNotification);

// Hard delete archived
router.delete("/archived", notificationController.deleteArchived);

export default router;