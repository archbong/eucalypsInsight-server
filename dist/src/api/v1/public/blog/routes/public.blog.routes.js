"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const express_rate_limit_1 = __importDefault(require("express-rate-limit"));
const apiKey_middleware_1 = require("@shared/middleware/apiKey.middleware");
const blog_controller_1 = require("../blog.controller");
const router = (0, express_1.Router)();
/**
 * =========================
 * Public Blog Access
 * =========================
 * - API Key required
 * - Org resolved from API key
 */
// Strict rate limiter for newsletter subscription (prevents email harvesting / spam)
const newsletterLimiter = (0, express_rate_limit_1.default)({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 5, // 5 subscribe attempts per IP per 15 min
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many subscription attempts. Please try again later.",
    },
});
// Stricter rate limiter for comment posting (prevents spam)
const commentLimiter = (0, express_rate_limit_1.default)({
    windowMs: 60 * 60 * 1000, // 1 hour
    max: 10, // 10 comments per IP per hour
    standardHeaders: true,
    legacyHeaders: false,
    message: {
        success: false,
        message: "Too many comments. Please try again later.",
    },
});
// Posts
router.get("/org/:orgId/posts", apiKey_middleware_1.resolveApiKey, blog_controller_1.blogController.getPosts);
router.get("/org/:orgId/posts/:slug", apiKey_middleware_1.resolveApiKey, blog_controller_1.blogController.getPost);
// Comments (public interaction) — rate limited
router.post("/org/:orgId/posts/:postId/comments", commentLimiter, apiKey_middleware_1.resolveApiKey, blog_controller_1.blogController.createComment);
router.get("/org/:orgId/posts/:postId/comments", apiKey_middleware_1.resolveApiKey, blog_controller_1.blogController.getComments);
// Newsletter (public marketing funnel) — rate limited
router.post("/org/:orgId/newsletter/subscribe", newsletterLimiter, apiKey_middleware_1.resolveApiKey, blog_controller_1.blogController.subscribe);
router.get("/newsletter/confirm/:token", blog_controller_1.blogController.confirmSubscription);
router.get("/newsletter/unsubscribe/:token", blog_controller_1.blogController.unsubscribe);
exports.default = router;
