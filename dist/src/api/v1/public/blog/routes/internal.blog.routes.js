"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authenticate_1 = require("@shared/middleware/authenticate");
const org_middleware_1 = require("@shared/middleware/org.middleware");
const blog_controller_1 = require("../blog.controller");
const router = (0, express_1.Router)();
/**
 * =========================
 * Internal Blog Management
 * =========================
 * - JWT required
 * - Org resolved via membership
 */
router.use(authenticate_1.authenticate);
// Posts
router.get("/:slug/posts", org_middleware_1.loadOrg, blog_controller_1.blogController.getPosts);
router.post("/:slug/posts", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), blog_controller_1.blogController.createPost);
router.patch("/:slug/posts/:postId", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), blog_controller_1.blogController.updatePost);
router.delete("/:slug/posts/:postId", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), blog_controller_1.blogController.deletePost);
router.get("/:slug/posts/:postId", org_middleware_1.loadOrg, blog_controller_1.blogController.getPost);
// Categories
router.get("/:slug/categories", org_middleware_1.loadOrg, blog_controller_1.blogController.getCategories);
router.post("/:slug/categories", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), blog_controller_1.blogController.createCategory);
router.patch("/:slug/categories/:categoryId", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), blog_controller_1.blogController.updateCategory);
router.delete("/:slug/categories/:categoryId", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), blog_controller_1.blogController.deleteCategory);
// Tags
router.get("/:slug/tags", org_middleware_1.loadOrg, blog_controller_1.blogController.getTags);
router.post("/:slug/tags", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), blog_controller_1.blogController.createTag);
router.delete("/:slug/tags/:tagId", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), blog_controller_1.blogController.deleteTag);
// Comments (moderation)
router.get("/:slug/posts/:postId/comments", org_middleware_1.loadOrg, blog_controller_1.blogController.getComments);
router.patch("/:slug/comments/:commentId/status", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), blog_controller_1.blogController.updateCommentStatus);
router.delete("/:slug/comments/:commentId", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), blog_controller_1.blogController.deleteComment);
// Newsletter subscribers (admin view)
router.get("/:slug/newsletter/subscribers", org_middleware_1.loadOrg, (0, org_middleware_1.requireRole)("OWNER", "ADMIN"), blog_controller_1.blogController.getSubscribers);
exports.default = router;
