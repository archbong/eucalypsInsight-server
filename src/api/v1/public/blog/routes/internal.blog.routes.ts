import { Router } from "express";
import { authenticate } from "@shared/middleware/authenticate";
import {
  loadOrg,
  loadOrgWithMembership,
  requireRole,
} from "@shared/middleware/org.middleware";
import { blogController } from "../blog.controller";

const router = Router();

/**
 * =========================
 * Internal Blog Management
 * =========================
 * - JWT required
 * - Org resolved via membership
 */

router.use(authenticate);

// Posts
router.get("/:slug/posts", loadOrg, blogController.getPosts);
router.post(
  "/:slug/posts",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  blogController.createPost,
);
router.patch(
  "/:slug/posts/:postId",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  blogController.updatePost,
);
router.delete(
  "/:slug/posts/:postId",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  blogController.deletePost,
);
router.get("/:slug/posts/:postId", loadOrg, blogController.getPost);

// Categories
router.get("/:slug/categories", loadOrg, blogController.getCategories);
router.post(
  "/:slug/categories",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  blogController.createCategory,
);
router.patch(
  "/:slug/categories/:categoryId",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  blogController.updateCategory,
);
router.delete(
  "/:slug/categories/:categoryId",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  blogController.deleteCategory,
);

// Tags
router.get("/:slug/tags", loadOrg, blogController.getTags);
router.post(
  "/:slug/tags",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  blogController.createTag,
);
router.delete(
  "/:slug/tags/:tagId",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  blogController.deleteTag,
);
router.patch(
  "/:slug/tags/:tagId",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  blogController.updateTag,
);

// Comments (moderation)
router.get(
  "/:slug/posts/:postId/comments",
  loadOrg,
  blogController.getComments,
);
router.patch(
  "/:slug/comments/:commentId/status",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  blogController.updateCommentStatus,
);
router.delete(
  "/:slug/comments/:commentId",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  blogController.deleteComment,
);

// Newsletter subscribers (admin view)
router.get(
  "/:slug/newsletter/subscribers",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  blogController.getSubscribers,
);

export default router;
