"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.blogController = void 0;
const blog_service_1 = require("./blog.service");
const blog_validator_1 = require("./blog.validator");
const response_1 = require("@shared/http/response");
const zodFieldError_util_1 = require("@shared/utils/zodFieldError.util");
exports.blogController = {
    // ── Categories ────────────────────────────────────────────────────────────
    async createCategory(req, res, next) {
        const result = blog_validator_1.createBlogCategorySchema.safeParse(req.body);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const category = await blog_service_1.blogService.createCategory(result.data, req.org.id, req.auth.userId);
            return response_1.HttpResponse.created(res, category);
        }
        catch (err) {
            next(err);
        }
    },
    async getCategories(req, res, next) {
        try {
            const categories = await blog_service_1.blogService.getCategories(req.org.id);
            return response_1.HttpResponse.success(res, categories);
        }
        catch (err) {
            next(err);
        }
    },
    async updateCategory(req, res, next) {
        const result = blog_validator_1.updateBlogCategorySchema.safeParse(req.body);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const category = await blog_service_1.blogService.updateCategory(req.params.categoryId, result.data, req.org.id, req.auth.userId);
            return response_1.HttpResponse.success(res, category);
        }
        catch (err) {
            next(err);
        }
    },
    async deleteCategory(req, res, next) {
        try {
            await blog_service_1.blogService.deleteCategory(req.params.categoryId, req.org.id, req.auth.userId);
            return response_1.HttpResponse.success(res, {
                message: "Category deleted successfully",
            });
        }
        catch (err) {
            next(err);
        }
    },
    // ── Tags ──────────────────────────────────────────────────────────────────
    async createTag(req, res, next) {
        const result = blog_validator_1.createBlogTagSchema.safeParse(req.body);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const tag = await blog_service_1.blogService.createTag(result.data, req.org.id, req.auth.userId);
            return response_1.HttpResponse.success(res, tag);
        }
        catch (err) {
            next(err);
        }
    },
    async getTags(req, res, next) {
        try {
            const tags = await blog_service_1.blogService.getTags(req.org.id);
            return response_1.HttpResponse.success(res, tags);
        }
        catch (err) {
            next(err);
        }
    },
    async deleteTag(req, res, next) {
        try {
            await blog_service_1.blogService.deleteTag(req.params.tagId, req.org.id, req.auth.userId);
            return response_1.HttpResponse.success(res, { message: "Tag deleted successfully" });
        }
        catch (err) {
            next(err);
        }
    },
    // ── Posts ─────────────────────────────────────────────────────────────────
    async createPost(req, res, next) {
        const result = blog_validator_1.createBlogPostSchema.safeParse(req.body);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const post = await blog_service_1.blogService.createPost(result.data, req.org.id, req.auth.userId);
            return response_1.HttpResponse.success(res, post);
        }
        catch (err) {
            next(err);
        }
    },
    async getPosts(req, res, next) {
        const result = blog_validator_1.blogPostQuerySchema.safeParse(req.query);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Invalid request query", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const isAuthenticated = !!req.auth?.userId;
            const orgId = req.org?.id ?? req.params.orgId;
            const data = await blog_service_1.blogService.getPosts(orgId, result.data, isAuthenticated);
            return response_1.HttpResponse.success(res, data);
        }
        catch (err) {
            next(err);
        }
    },
    async getPost(req, res, next) {
        try {
            const isAuthenticated = !!req.auth?.userId;
            const orgId = req.org?.id ?? req.params.orgId;
            const post = await blog_service_1.blogService.getPost(req.params.slug, orgId, isAuthenticated);
            return response_1.HttpResponse.success(res, post);
        }
        catch (err) {
            next(err);
        }
    },
    async updatePost(req, res, next) {
        const result = blog_validator_1.updateBlogPostSchema.safeParse(req.body);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const post = await blog_service_1.blogService.updatePost(req.params.postId, result.data, req.org.id, req.auth.userId);
            return response_1.HttpResponse.success(res, post);
        }
        catch (err) {
            next(err);
        }
    },
    async deletePost(req, res, next) {
        try {
            await blog_service_1.blogService.deletePost(req.params.postId, req.org.id, req.auth.userId);
            return response_1.HttpResponse.success(res, {
                message: "Post deleted successfully",
            });
        }
        catch (err) {
            next(err);
        }
    },
    // ── Comments ──────────────────────────────────────────────────────────────
    async createComment(req, res, next) {
        const result = blog_validator_1.createCommentSchema.safeParse(req.body);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const userId = req.auth?.userId;
            const orgId = req.org?.id ?? req.params.orgId;
            const comment = await blog_service_1.blogService.createComment(req.params.postId, result.data, orgId, userId);
            return response_1.HttpResponse.success(res, comment);
        }
        catch (err) {
            next(err);
        }
    },
    async getComments(req, res, next) {
        try {
            const isAdmin = ["OWNER", "ADMIN"].includes(req.member?.role);
            const orgId = req.org?.id ?? req.params.orgId;
            const comments = await blog_service_1.blogService.getComments(req.params.postId, orgId, isAdmin);
            return response_1.HttpResponse.success(res, comments);
        }
        catch (err) {
            next(err);
        }
    },
    async updateCommentStatus(req, res, next) {
        const result = blog_validator_1.updateCommentStatusSchema.safeParse(req.body);
        if (!result.success) {
            res.status(400).json({ success: false, errors: (0, zodFieldError_util_1.zodFieldError)(result) });
            return;
        }
        try {
            const comment = await blog_service_1.blogService.updateCommentStatus(req.params.commentId, result.data, req.org.id, req.auth.userId);
            return response_1.HttpResponse.success(res, comment);
        }
        catch (err) {
            next(err);
        }
    },
    async deleteComment(req, res, next) {
        try {
            await blog_service_1.blogService.deleteComment(req.params.commentId, req.org.id, req.auth.userId);
            return response_1.HttpResponse.success(res, {
                message: "Comment deleted successfully",
            });
        }
        catch (err) {
            next(err);
        }
    },
    // ── Newsletter ────────────────────────────────────────────────────────────
    async subscribe(req, res, next) {
        const result = blog_validator_1.subscribeNewsletterSchema.safeParse(req.body);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const orgId = req.org?.id ?? req.params.orgId;
            await blog_service_1.blogService.subscribe(result.data, orgId);
            return response_1.HttpResponse.success(res, {
                message: "Subscribed! Please check your email to confirm.",
            });
        }
        catch (err) {
            next(err);
        }
    },
    async confirmSubscription(req, res, next) {
        try {
            await blog_service_1.blogService.confirmSubscription(req.params.token);
            return response_1.HttpResponse.success(res, {
                message: "Email confirmed successfully!",
            });
        }
        catch (err) {
            next(err);
        }
    },
    async unsubscribe(req, res, next) {
        try {
            await blog_service_1.blogService.unsubscribe(req.params.token);
            return response_1.HttpResponse.success(res, {
                message: "Unsubscribed successfully",
            });
        }
        catch (err) {
            next(err);
        }
    },
    async getSubscribers(req, res, next) {
        try {
            const page = parseInt(req.query.page) || 1;
            const limit = parseInt(req.query.limit) || 20;
            const data = await blog_service_1.blogService.getSubscribers(req.org.id, page, limit);
            return response_1.HttpResponse.success(res, data);
        }
        catch (err) {
            next(err);
        }
    },
    async getBlogStats(req, res, next) {
        try {
            const orgId = req.query.orgId;
            const stats = await blog_service_1.blogService.getBlogStats(orgId || req.org?.id);
            return response_1.HttpResponse.success(res, { data: stats });
        }
        catch (err) {
            next(err);
        }
    },
};
