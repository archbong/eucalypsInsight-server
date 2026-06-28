import { Router } from "express";
import rateLimit from "express-rate-limit";
import { resolveApiKey } from "@shared/middleware/apiKey.middleware";
import { blogController } from "../blog.controller";

const router = Router();

/**
 * =========================
 * Public Blog Access
 * =========================
 * - API Key required
 * - Org resolved from API key
 */

// Strict rate limiter for newsletter subscription (prevents email harvesting / spam)
const newsletterLimiter = rateLimit({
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
const commentLimiter = rateLimit({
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
router.get("/org/:orgId/posts", resolveApiKey, blogController.getPosts);
router.get("/org/:orgId/posts/:slug", resolveApiKey, blogController.getPost);

// Comments (public interaction) — rate limited
router.post(
  "/org/:orgId/posts/:postId/comments",
  commentLimiter,
  resolveApiKey,
  blogController.createComment,
);
router.get(
  "/org/:orgId/posts/:postId/comments",
  resolveApiKey,
  blogController.getComments,
);

// Newsletter (public marketing funnel) — rate limited
router.post(
  "/org/:orgId/newsletter/subscribe",
  newsletterLimiter,
  resolveApiKey,
  blogController.subscribe,
);
router.get("/newsletter/confirm/:token", blogController.confirmSubscription);
router.get("/newsletter/unsubscribe/:token", blogController.unsubscribe);

export default router;
