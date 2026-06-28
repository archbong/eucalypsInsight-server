import { Router } from "express";
import { authenticate } from "@shared/middleware/authenticate";
import { loadOrg } from "@shared/middleware/org.middleware";
import { notificationController } from "../notification.controller";

const router = Router();

router.use(authenticate);
router.use(loadOrg);

// ── Core ───────────────────────────────
router.get("/", notificationController.getNotifications);
router.get("/:notificationId", notificationController.getNotification);

// ── User actions ───────────────────────
router.patch("/read", notificationController.markAsRead);
router.patch("/read-all", notificationController.markAllAsRead);
router.patch("/archive", notificationController.archiveNotifications);

// ── Insights ───────────────────────────
router.get("/stats", notificationController.getStats);
router.get("/unread-count", notificationController.getUnreadCount);

// ── Preferences (user-level) ───────────
router.get("/preferences", notificationController.getPreferences);
router.patch("/preferences", notificationController.updatePreferences);

export default router;