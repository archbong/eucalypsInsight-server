import { Router } from "express";
import { authenticate } from "@shared/middleware/authenticate";
import {
  loadOrg,
  loadOrgWithMembership,
  requireRole,
} from "@shared/middleware/org.middleware";
import { notificationController } from "./notification.controller";

const router = Router();
router.use(authenticate);

// ── Statistics (must be before /:slug/:notificationId) ────
router.get("/:slug/stats", loadOrg, notificationController.getStats);
router.get(
  "/:slug/unread-count",
  loadOrg,
  notificationController.getUnreadCount,
);

// ── Preferences ────────────────────────────────────────────
router.get(
  "/:slug/preferences",
  loadOrg,
  notificationController.getPreferences,
);
router.patch(
  "/:slug/preferences",
  loadOrg,
  notificationController.updatePreferences,
);

// ── Batch operations (must be before /:slug/:notificationId) ──
router.patch("/:slug/read", loadOrg, notificationController.markAsRead);
router.patch("/:slug/read-all", loadOrg, notificationController.markAllAsRead);
router.patch(
  "/:slug/archive",
  loadOrg,
  notificationController.archiveNotifications,
);
router.delete(
  "/:slug/archived",
  loadOrg,
  notificationController.deleteArchived,
);

// ── Notifications ──────────────────────────────────────────
router.get("/:slug", loadOrg, notificationController.getNotifications);
router.post(
  "/:slug",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  notificationController.createNotification,
);
router.get(
  "/:slug/:notificationId",
  loadOrg,
  notificationController.getNotification,
);
router.delete(
  "/:slug/:notificationId",
  loadOrg,
  notificationController.deleteNotification,
);

export default router;
