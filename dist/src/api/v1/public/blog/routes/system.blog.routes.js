"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authenticate_1 = require("@shared/middleware/authenticate");
const org_middleware_1 = require("@shared/middleware/org.middleware");
const blog_controller_1 = require("../blog.controller");
const router = (0, express_1.Router)();
/**
 * =========================
 * System Blog Analytics
 * =========================
 * - Platform-level access only
 * - Requires authentication + system admin privileges
 */
router.use(authenticate_1.authenticate);
router.use(org_middleware_1.requireSystemAdmin);
router.get("/stats", blog_controller_1.blogController.getBlogStats);
exports.default = router;
