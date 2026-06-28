import { z } from "zod";
import { PostStatus, CommentStatus } from "@prisma/client";

// ── Blog Category ─────────────────────────────────────────────────────────────
export const createBlogCategorySchema = z.object({
  name: z.string().min(1, "Category name is required"),
  slug: z
    .string()
    .min(1)
    .regex(
      /^[a-z0-9-]+$/,
      "Slug can only contain lowercase letters, numbers and hyphens",
    ),
  description: z.string().optional(),
});

export const updateBlogCategorySchema = createBlogCategorySchema.partial();

// ── Blog Tag ──────────────────────────────────────────────────────────────────
export const createBlogTagSchema = z.object({
  name: z.string().min(1, "Tag name is required"),
  slug: z
    .string()
    .min(1)
    .regex(
      /^[a-z0-9-]+$/,
      "Slug can only contain lowercase letters, numbers and hyphens",
    ),
});

// ── Blog Post ─────────────────────────────────────────────────────────────────
export const createBlogPostSchema = z.object({
  title: z.string().min(1, "Title is required"),
  slug: z
    .string()
    .min(1)
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase with hyphens")
    .optional(),
  excerpt: z.string().optional(),
  content: z.string().min(1, "Content is required"),
  coverImage: z.string().url().optional().or(z.literal("")),
  status: z.nativeEnum(PostStatus).default("DRAFT"),
  isFeatured: z.boolean().default(false),
  isPinned: z.boolean().default(false),
  isInternal: z.boolean().default(false),
  categoryId: z.string().optional().or(z.literal("")),
  tagIds: z.array(z.string()).optional(),
  metaTitle: z.string().optional().or(z.literal("")),
  metaDescription: z
    .string()
    .max(160, "Meta description should not exceed 160 characters")
    .optional()
    .or(z.literal("")),
  metaKeywords: z.string().optional().or(z.literal("")),
});

export const updateBlogPostSchema = createBlogPostSchema.partial();

export const blogPostQuerySchema = z.object({
  status: z.nativeEnum(PostStatus).optional(),
  categoryId: z.string().optional(),
  tagId: z.string().optional(),
  isFeatured: z.coerce.boolean().optional(),
  isPinned: z.coerce.boolean().optional(),
  isInternal: z.coerce.boolean().optional(),
  search: z.string().optional(),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(10),
});

// ── Blog Comment ──────────────────────────────────────────────────────────────
export const createCommentSchema = z.object({
  content: z.string().min(1, "Comment cannot be empty").max(1000),
  guestName: z.string().optional(),
  guestEmail: z.string().email().optional(),
  parentId: z.string().optional(),
});

export const updateCommentStatusSchema = z.object({
  status: z.nativeEnum(CommentStatus),
});

// ── Newsletter ─────────────────────────────────────────────────────────────────
export const subscribeNewsletterSchema = z.object({
  email: z.string().email("Invalid email address"),
  firstName: z.string().optional(),
});

export type CreateBlogCategoryInput = z.infer<typeof createBlogCategorySchema>;
export type UpdateBlogCategoryInput = z.infer<typeof updateBlogCategorySchema>;
export type CreateBlogTagInput = z.infer<typeof createBlogTagSchema>;
export type CreateBlogPostInput = z.infer<typeof createBlogPostSchema>;
export type UpdateBlogPostInput = z.infer<typeof updateBlogPostSchema>;
export type BlogPostQueryInput = z.infer<typeof blogPostQuerySchema>;
export type CreateCommentInput = z.infer<typeof createCommentSchema>;
export type UpdateCommentStatusInput = z.infer<
  typeof updateCommentStatusSchema
>;
export type SubscribeNewsletterInput = z.infer<
  typeof subscribeNewsletterSchema
>;
