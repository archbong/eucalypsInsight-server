import { Request, Response, NextFunction } from "express";
import { blogService } from "./blog.service";
import {
  createBlogCategorySchema,
  updateBlogCategorySchema,
  createBlogTagSchema,
  createBlogPostSchema,
  updateBlogPostSchema,
  blogPostQuerySchema,
  createCommentSchema,
  updateCommentStatusSchema,
  subscribeNewsletterSchema,
} from "./blog.validator";
import { HttpResponse } from "@shared/http/response";
import { zodFieldError } from "@shared/utils/zodFieldError.util";

export const blogController = {
  // ── Categories ────────────────────────────────────────────────────────────
  async createCategory(req: Request, res: Response, next: NextFunction) {
    const result = createBlogCategorySchema.safeParse(req.body);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Invalid request body",
        zodFieldError(result),
      );
    }

    try {
      const category = await blogService.createCategory(
        result.data,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.created(res, category);
    } catch (err) {
      next(err);
    }
  },

  async getCategories(req: Request, res: Response, next: NextFunction) {
    try {
      const categories = await blogService.getCategories(req.org!.id);
      return HttpResponse.success(res, categories);
    } catch (err) {
      next(err);
    }
  },

  async updateCategory(req: Request, res: Response, next: NextFunction) {
    const result = updateBlogCategorySchema.safeParse(req.body);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Invalid request body",
        zodFieldError(result),
      );
    }
    try {
      const category = await blogService.updateCategory(
        req.params.categoryId as string,
        result.data,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.success(res, category);
    } catch (err) {
      next(err);
    }
  },

  async deleteCategory(req: Request, res: Response, next: NextFunction) {
    try {
      await blogService.deleteCategory(
        req.params.categoryId as string,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.success(res, {
        message: "Category deleted successfully",
      });
    } catch (err) {
      next(err);
    }
  },

  // ── Tags ──────────────────────────────────────────────────────────────────
  async createTag(req: Request, res: Response, next: NextFunction) {
    const result = createBlogTagSchema.safeParse(req.body);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Invalid request body",
        zodFieldError(result),
      );
    }
    try {
      const tag = await blogService.createTag(
        result.data,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.success(res, tag);
    } catch (err) {
      next(err);
    }
  },

  async getTags(req: Request, res: Response, next: NextFunction) {
    try {
      const tags = await blogService.getTags(req.org!.id);
      return HttpResponse.success(res, tags);
    } catch (err) {
      next(err);
    }
  },

  async deleteTag(req: Request, res: Response, next: NextFunction) {
    try {
      await blogService.deleteTag(
        req.params.tagId as string,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.success(res, { message: "Tag deleted successfully" });
    } catch (err) {
      next(err);
    }
  },

  async updateTag(req: Request, res: Response, next: NextFunction) {
    try {
      const tag = await blogService.updateTag(
        req.params.tagId as string,
        req.body,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.success(res, tag);
    } catch (err) {
      next(err);
    }
  },

  // ── Posts ─────────────────────────────────────────────────────────────────
  async createPost(req: Request, res: Response, next: NextFunction) {
    const result = createBlogPostSchema.safeParse(req.body);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Invalid request body",
        zodFieldError(result),
      );
    }
    try {
      const post = await blogService.createPost(
        result.data,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.success(res, post);
    } catch (err) {
      next(err);
    }
  },

  async getPosts(req: Request, res: Response, next: NextFunction) {
    const result = blogPostQuerySchema.safeParse(req.query);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Invalid request query",
        zodFieldError(result),
      );
    }
    try {
      const isAuthenticated = !!(req as Request).auth?.userId;
      const orgId = (req as any).org?.id ?? req.params.orgId;
      const data = await blogService.getPosts(
        orgId,
        result.data,
        isAuthenticated,
      );
      return HttpResponse.success(res, data);
    } catch (err) {
      next(err);
    }
  },

  async getPost(req: Request, res: Response, next: NextFunction) {
    try {
      const isAuthenticated = !!(req as Request).auth?.userId;
      const orgId = (req as any).org?.id ?? req.params.orgId;
      const post = await blogService.getPost(
        req.params.postId as string,
        orgId,
        isAuthenticated,
      );
      return HttpResponse.success(res, post);
    } catch (err) {
      next(err);
    }
  },

  async updatePost(req: Request, res: Response, next: NextFunction) {
    const result = updateBlogPostSchema.safeParse(req.body);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Invalid request body",
        zodFieldError(result),
      );
    }
    try {
      const post = await blogService.updatePost(
        req.params.postId as string,
        result.data,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.success(res, post);
    } catch (err) {
      next(err);
    }
  },

  async deletePost(req: Request, res: Response, next: NextFunction) {
    try {
      await blogService.deletePost(
        req.params.postId as string,
        (req as any).org.id,
        req.auth!.userId,
      );
      return HttpResponse.success(res, {
        message: "Post deleted successfully",
      });
    } catch (err) {
      next(err);
    }
  },

  // ── Comments ──────────────────────────────────────────────────────────────
  async createComment(req: Request, res: Response, next: NextFunction) {
    const result = createCommentSchema.safeParse(req.body);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Invalid request body",
        zodFieldError(result),
      );
    }
    try {
      const userId = (req as Request).auth?.userId;
      const orgId = (req as any).org?.id ?? req.params.orgId;
      const comment = await blogService.createComment(
        req.params.postId as string,
        result.data,
        orgId,
        userId,
      );
      return HttpResponse.success(res, comment);
    } catch (err) {
      next(err);
    }
  },

  async getComments(req: Request, res: Response, next: NextFunction) {
    try {
      const isAdmin = ["OWNER", "ADMIN"].includes((req as any).member?.role);
      const orgId = (req as any).org?.id ?? req.params.orgId;
      const comments = await blogService.getComments(
        req.params.postId as string,
        orgId,
        isAdmin,
      );
      return HttpResponse.success(res, comments);
    } catch (err) {
      next(err);
    }
  },

  async updateCommentStatus(req: Request, res: Response, next: NextFunction) {
    const result = updateCommentStatusSchema.safeParse(req.body);
    if (!result.success) {
      res.status(400).json({ success: false, errors: zodFieldError(result) });
      return;
    }
    try {
      const comment = await blogService.updateCommentStatus(
        req.params.commentId as string,
        result.data,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.success(res, comment);
    } catch (err) {
      next(err);
    }
  },

  async deleteComment(req: Request, res: Response, next: NextFunction) {
    try {
      await blogService.deleteComment(
        req.params.commentId as string,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.success(res, {
        message: "Comment deleted successfully",
      });
    } catch (err) {
      next(err);
    }
  },

  // ── Newsletter ────────────────────────────────────────────────────────────
  async subscribe(req: Request, res: Response, next: NextFunction) {
    const result = subscribeNewsletterSchema.safeParse(req.body);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Invalid request body",
        zodFieldError(result),
      );
    }
    try {
      const orgId = (req as any).org?.id ?? req.params.orgId;
      await blogService.subscribe(result.data, orgId);
      return HttpResponse.success(res, {
        message: "Subscribed! Please check your email to confirm.",
      });
    } catch (err) {
      next(err);
    }
  },

  async confirmSubscription(req: Request, res: Response, next: NextFunction) {
    try {
      await blogService.confirmSubscription(req.params.token as string);
      return HttpResponse.success(res, {
        message: "Email confirmed successfully!",
      });
    } catch (err) {
      next(err);
    }
  },

  async unsubscribe(req: Request, res: Response, next: NextFunction) {
    try {
      await blogService.unsubscribe(req.params.token as string);
      return HttpResponse.success(res, {
        message: "Unsubscribed successfully",
      });
    } catch (err) {
      next(err);
    }
  },

  async getSubscribers(req: Request, res: Response, next: NextFunction) {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      const data = await blogService.getSubscribers(req.org!.id, page, limit);
      return HttpResponse.success(res, data);
    } catch (err) {
      next(err);
    }
  },

  async getBlogStats(req: Request, res: Response, next: NextFunction) {
    try {
      const orgId = req.query.orgId as string | undefined;
      const stats = await blogService.getBlogStats(orgId || req.org?.id);
      return HttpResponse.success(res, { data: stats });
    } catch (err) {
      next(err);
    }
  },
};
