"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authenticate_1 = require("@shared/middleware/authenticate");
const org_middleware_1 = require("@shared/middleware/org.middleware");
const notification_controller_1 = require("../notification.controller");
const router = (0, express_1.Router)();
router.use(authenticate_1.authenticate);
router.use(org_middleware_1.loadOrg);
router.use((0, org_middleware_1.requireRole)("OWNER", "ADMIN"));
// System-level notification creation
router.post("/", notification_controller_1.notificationController.createNotification);
// Hard delete archived
router.delete("/archived", notification_controller_1.notificationController.deleteArchived);
exports.default = router;
