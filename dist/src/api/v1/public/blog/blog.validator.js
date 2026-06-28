"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.subscribeNewsletterSchema = exports.updateCommentStatusSchema = exports.createCommentSchema = exports.blogPostQuerySchema = exports.updateBlogPostSchema = exports.createBlogPostSchema = exports.createBlogTagSchema = exports.updateBlogCategorySchema = exports.createBlogCategorySchema = void 0;
const zod_1 = require("zod");
const client_1 = require("@prisma/client");
// ── Blog Category ─────────────────────────────────────────────────────────────
exports.createBlogCategorySchema = zod_1.z.object({
    name: zod_1.z.string().min(1, "Category name is required"),
    slug: zod_1.z.string().min(1).regex(/^[a-z0-9-]+$/, "Slug can only contain lowercase letters, numbers and hyphens"),
    description: zod_1.z.string().optional(),
});
exports.updateBlogCategorySchema = exports.createBlogCategorySchema.partial();
// ── Blog Tag ──────────────────────────────────────────────────────────────────
exports.createBlogTagSchema = zod_1.z.object({
    name: zod_1.z.string().min(1, "Tag name is required"),
    slug: zod_1.z.string().min(1).regex(/^[a-z0-9-]+$/, "Slug can only contain lowercase letters, numbers and hyphens"),
});
// ── Blog Post ─────────────────────────────────────────────────────────────────
exports.createBlogPostSchema = zod_1.z.object({
    title: zod_1.z.string().min(1, "Title is required"),
    slug: zod_1.z.string().min(1).regex(/^[a-z0-9-]+$/, "Slug must be lowercase with hyphens"),
    excerpt: zod_1.z.string().optional(),
    content: zod_1.z.string().min(1, "Content is required"),
    coverImage: zod_1.z.string().url().optional(),
    status: zod_1.z.nativeEnum(client_1.PostStatus).default("DRAFT"),
    isFeatured: zod_1.z.boolean().default(false),
    isPinned: zod_1.z.boolean().default(false),
    isInternal: zod_1.z.boolean().default(false),
    categoryId: zod_1.z.string().optional(),
    tagIds: zod_1.z.array(zod_1.z.string()).optional(),
    metaTitle: zod_1.z.string().optional(),
    metaDescription: zod_1.z.string().max(160, "Meta description should not exceed 160 characters").optional(),
    metaKeywords: zod_1.z.string().optional(),
});
exports.updateBlogPostSchema = exports.createBlogPostSchema.partial();
exports.blogPostQuerySchema = zod_1.z.object({
    status: zod_1.z.nativeEnum(client_1.PostStatus).optional(),
    categoryId: zod_1.z.string().optional(),
    tagId: zod_1.z.string().optional(),
    isFeatured: zod_1.z.coerce.boolean().optional(),
    isPinned: zod_1.z.coerce.boolean().optional(),
    isInternal: zod_1.z.coerce.boolean().optional(),
    search: zod_1.z.string().optional(),
    page: zod_1.z.coerce.number().min(1).default(1),
    limit: zod_1.z.coerce.number().min(1).max(100).default(10),
});
// ── Blog Comment ──────────────────────────────────────────────────────────────
exports.createCommentSchema = zod_1.z.object({
    content: zod_1.z.string().min(1, "Comment cannot be empty").max(1000),
    guestName: zod_1.z.string().optional(),
    guestEmail: zod_1.z.string().email().optional(),
    parentId: zod_1.z.string().optional(),
});
exports.updateCommentStatusSchema = zod_1.z.object({
    status: zod_1.z.nativeEnum(client_1.CommentStatus),
});
// ── Newsletter ─────────────────────────────────────────────────────────────────
exports.subscribeNewsletterSchema = zod_1.z.object({
    email: zod_1.z.string().email("Invalid email address"),
    firstName: zod_1.z.string().optional(),
});
