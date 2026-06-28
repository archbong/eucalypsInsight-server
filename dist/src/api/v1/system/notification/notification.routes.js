"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authenticate_1 = require("@shared/middleware/authenticate");
const org_middleware_1 = require("@shared/middleware/org.middleware");
const notification_controller_1 = require("./notification.controller");
const router = (0, express_1.Router)();
router.use(authenticate_1.authenticate);
// ── Statistics (must be before /:slug/:notificationId) ────
router.get("/:slug/stats", org_middleware_1.loadOrg, notification_controller_1.notificationController.getStats);
router.get("/:slug/unread-count", org_middleware_1.loadOrg, notification_controller_1.notificationController.getUnreadCount);
// ── Preferences ────────────────────────────────────────────
router.get("/:slug/preferences", org_middleware_1.loadOrg, notification_controller_1.notificationController.getPreferences);
router.patch("/:slug/preferences", org_middleware_1.loadOrg, notification_controller_1.notificationController.updatePreferences);
// ── Batch operations (must be before /:slug/:notificationId) ──
router.patch("/:slug/read", org_middleware_1.loadOrg, notification_controller_1.notificationController.markAsRead);
router.patch("/:slug/read-all", org_middleware_1.loadOrg, notification_controller_1.notificationController.markAllAsRead);
router.patch("/:slug/archive", org_middleware_1.loadOrg, notification_controller_1.notificationController.archiveNotifications);
router.delete("/:slug/archived", org_middleware_1.loadOrg, notification_controller_1.notificationController.deleteArchived);
// ── Notifications ──────────────────────────────────────────
router.get("/:slug", org_middleware_1.loadOrg, notification_controller_1.notificationController.getNotifications);
router.post("/:slug", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), notification_controller_1.notificationController.createNotification);
router.get("/:slug/:notificationId", org_middleware_1.loadOrg, notification_controller_1.notificationController.getNotification);
router.delete("/:slug/:notificationId", org_middleware_1.loadOrg, notification_controller_1.notificationController.deleteNotification);
exports.default = router;
