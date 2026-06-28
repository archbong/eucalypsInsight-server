import { Router } from "express";
import { authenticate } from "@shared/middleware/authenticate";
import { loadOrg } from "@shared/middleware/org.middleware";
import { notificationController } from "../notification.controller";

const router = Router();

router.use(authenticate);
router.use(loadOrg);

// Safe read-only operations
router.get("/", notificationController.getNotifications);
router.patch("/read", notificationController.markAsRead);
router.get("/preferences", notificationController.getPreferences);

export default router;