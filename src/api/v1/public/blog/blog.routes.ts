import { Router } from "express";
import { authenticate } from "@shared/middleware/authenticate";
import { loadOrg, requireRole } from "@shared/middleware/org.middleware";
import { blogController } from "./blog.controller";

const router = Router();

// ── Public routes (no auth required) ─────────────────────────────────────────
// Uses orgId from URL param for public blog access
router.get("/public/:orgId/posts", blogController.getPosts);
router.get("/public/:orgId/posts/:slug", blogController.getPost);
router.get("/public/:orgId/posts/:postId/comments", blogController.getComments);
router.post("/public/:orgId/posts/:postId/comments", blogController.createComment);
router.post("/public/:orgId/newsletter/subscribe", blogController.subscribe);
router.get("/public/newsletter/confirm/:token", blogController.confirmSubscription);
router.get("/public/newsletter/unsubscribe/:token", blogController.unsubscribe);

// ── Authenticated routes (org members) ───────────────────────────────────────
router.use(authenticate);

// Blog stats
router.get("/:slug/stats", loadOrg, requireRole("OWNER", "ADMIN"), blogController.getBlogStats);

// Categories
router.get("/:slug/categories", loadOrg, blogController.getCategories);
router.post("/:slug/categories", loadOrg, requireRole("OWNER", "ADMIN"), blogController.createCategory);
router.patch("/:slug/categories/:categoryId", loadOrg, requireRole("OWNER", "ADMIN"), blogController.updateCategory);
router.delete("/:slug/categories/:categoryId", loadOrg, requireRole("OWNER", "ADMIN"), blogController.deleteCategory);

// Tags
router.get("/:slug/tags", loadOrg, blogController.getTags);
router.post("/:slug/tags", loadOrg, requireRole("OWNER", "ADMIN"), blogController.createTag);
router.delete("/:slug/tags/:tagId", loadOrg, requireRole("OWNER", "ADMIN"), blogController.deleteTag);

// Posts (internal/admin view — sees drafts, internal posts)
router.get("/:slug/posts", loadOrg, blogController.getPosts);
router.post("/:slug/posts", loadOrg, requireRole("OWNER", "ADMIN"), blogController.createPost);
router.get("/:slug/posts/:slug", loadOrg, blogController.getPost);
router.patch("/:slug/posts/:postId", loadOrg, requireRole("OWNER", "ADMIN"), blogController.updatePost);
router.delete("/:slug/posts/:postId", loadOrg, requireRole("OWNER", "ADMIN"), blogController.deletePost);

// Comments (admin moderation)
router.get("/:slug/posts/:postId/comments", loadOrg, blogController.getComments);
router.post("/:slug/posts/:postId/comments", loadOrg, blogController.createComment);
router.patch("/:slug/comments/:commentId/status", loadOrg, requireRole("OWNER", "ADMIN"), blogController.updateCommentStatus);
router.delete("/:slug/comments/:commentId", loadOrg, requireRole("OWNER", "ADMIN"), blogController.deleteComment);

// Newsletter (admin)
router.get("/:slug/newsletter/subscribers", loadOrg, requireRole("OWNER", "ADMIN"), blogController.getSubscribers);

export default router;