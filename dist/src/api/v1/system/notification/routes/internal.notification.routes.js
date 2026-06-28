"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authenticate_1 = require("@shared/middleware/authenticate");
const org_middleware_1 = require("@shared/middleware/org.middleware");
const notification_controller_1 = require("../notification.controller");
const router = (0, express_1.Router)();
router.use(authenticate_1.authenticate);
router.use(org_middleware_1.loadOrg);
// ── Core ───────────────────────────────
router.get("/", notification_controller_1.notificationController.getNotifications);
router.get("/:notificationId", notification_controller_1.notificationController.getNotification);
// ── User actions ───────────────────────
router.patch("/read", notification_controller_1.notificationController.markAsRead);
router.patch("/read-all", notification_controller_1.notificationController.markAllAsRead);
router.patch("/archive", notification_controller_1.notificationController.archiveNotifications);
// ── Insights ───────────────────────────
router.get("/stats", notification_controller_1.notificationController.getStats);
router.get("/unread-count", notification_controller_1.notificationController.getUnreadCount);
// ── Preferences (user-level) ───────────
router.get("/preferences", notification_controller_1.notificationController.getPreferences);
router.patch("/preferences", notification_controller_1.notificationController.updatePreferences);
exports.default = router;
