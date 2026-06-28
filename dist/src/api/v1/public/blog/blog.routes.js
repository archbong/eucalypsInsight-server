"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authenticate_1 = require("@shared/middleware/authenticate");
const org_middleware_1 = require("@shared/middleware/org.middleware");
const blog_controller_1 = require("./blog.controller");
const router = (0, express_1.Router)();
// ── Public routes (no auth required) ─────────────────────────────────────────
// Uses orgId from URL param for public blog access
router.get("/public/:orgId/posts", blog_controller_1.blogController.getPosts);
router.get("/public/:orgId/posts/:slug", blog_controller_1.blogController.getPost);
router.get("/public/:orgId/posts/:postId/comments", blog_controller_1.blogController.getComments);
router.post("/public/:orgId/posts/:postId/comments", blog_controller_1.blogController.createComment);
router.post("/public/:orgId/newsletter/subscribe", blog_controller_1.blogController.subscribe);
router.get("/public/newsletter/confirm/:token", blog_controller_1.blogController.confirmSubscription);
router.get("/public/newsletter/unsubscribe/:token", blog_controller_1.blogController.unsubscribe);
// ── Authenticated routes (org members) ───────────────────────────────────────
router.use(authenticate_1.authenticate);
// Blog stats
router.get("/:slug/stats", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), blog_controller_1.blogController.getBlogStats);
// Categories
router.get("/:slug/categories", org_middleware_1.loadOrg, blog_controller_1.blogController.getCategories);
router.post("/:slug/categories", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), blog_controller_1.blogController.createCategory);
router.patch("/:slug/categories/:categoryId", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), blog_controller_1.blogController.updateCategory);
router.delete("/:slug/categories/:categoryId", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), blog_controller_1.blogController.deleteCategory);
// Tags
router.get("/:slug/tags", org_middleware_1.loadOrg, blog_controller_1.blogController.getTags);
router.post("/:slug/tags", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), blog_controller_1.blogController.createTag);
router.delete("/:slug/tags/:tagId", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), blog_controller_1.blogController.deleteTag);
// Posts (internal/admin view — sees drafts, internal posts)
router.get("/:slug/posts", org_middleware_1.loadOrg, blog_controller_1.blogController.getPosts);
router.post("/:slug/posts", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), blog_controller_1.blogController.createPost);
router.get("/:slug/posts/:slug", org_middleware_1.loadOrg, blog_controller_1.blogController.getPost);
router.patch("/:slug/posts/:postId", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), blog_controller_1.blogController.updatePost);
router.delete("/:slug/posts/:postId", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), blog_controller_1.blogController.deletePost);
// Comments (admin moderation)
router.get("/:slug/posts/:postId/comments", org_middleware_1.loadOrg, blog_controller_1.blogController.getComments);
router.post("/:slug/posts/:postId/comments", org_middleware_1.loadOrg, blog_controller_1.blogController.createComment);
router.patch("/:slug/comments/:commentId/status", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), blog_controller_1.blogController.updateCommentStatus);
router.delete("/:slug/comments/:commentId", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), blog_controller_1.blogController.deleteComment);
// Newsletter (admin)
router.get("/:slug/newsletter/subscribers", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), blog_controller_1.blogController.getSubscribers);
exports.default = router;
