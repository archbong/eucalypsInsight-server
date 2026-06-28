"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authenticate_1 = require("@shared/middleware/authenticate");
const org_middleware_1 = require("@shared/middleware/org.middleware");
const notification_controller_1 = require("../notification.controller");
const router = (0, express_1.Router)();
router.use(authenticate_1.authenticate);
router.use(org_middleware_1.loadOrg);
// Safe read-only operations
router.get("/", notification_controller_1.notificationController.getNotifications);
router.patch("/read", notification_controller_1.notificationController.markAsRead);
router.get("/preferences", notification_controller_1.notificationController.getPreferences);
exports.default = router;
