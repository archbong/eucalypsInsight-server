import crypto from "crypto";
import { prisma } from "@lib/prisma";
import { auditService } from "@v1/system/audit/audit.service";
import { Prisma } from "@prisma/client";
import type {
  CreateBlogCategoryInput,
  UpdateBlogCategoryInput,
  CreateBlogTagInput,
  CreateBlogPostInput,
  UpdateBlogPostInput,
  BlogPostQueryInput,
  CreateCommentInput,
  UpdateCommentStatusInput,
  SubscribeNewsletterInput,
} from "./blog.validator";

export const blogService = {
  // ── Categories ────────────────────────────────────────────────────────────
  async createCategory(
    input: CreateBlogCategoryInput,
    organizationId: string,
    userId: string,
  ) {
    const existing = await prisma.blogCategory.findUnique({
      where: { organizationId_slug: { organizationId, slug: input.slug } },
    });
    if (existing) throw new Error("A category with this slug already exists");

    const category = await prisma.blogCategory.create({
      data: { ...input, organizationId },
    });

    await auditService.log({
      action: "CREATED",
      entity: "BlogCategory",
      entityId: category.id,
      organizationId,
      userId,
    });

    return category;
  },

  async getCategories(organizationId: string) {
    return prisma.blogCategory.findMany({
      where: { organizationId },
      include: { _count: { select: { posts: true } } },
      orderBy: { name: "asc" },
    });
  },

  async updateCategory(
    categoryId: string,
    input: UpdateBlogCategoryInput,
    organizationId: string,
    userId: string,
  ) {
    const category = await prisma.blogCategory.findFirst({
      where: { id: categoryId, organizationId },
    });
    if (!category) throw new Error("Category not found");

    const updated = await prisma.blogCategory.update({
      where: { id: categoryId },
      data: input,
    });

    await auditService.log({
      action: "UPDATED",
      entity: "BlogCategory",
      entityId: categoryId,
      organizationId,
      userId,
    });

    return updated;
  },

  async deleteCategory(
    categoryId: string,
    organizationId: string,
    userId: string,
  ) {
    const category = await prisma.blogCategory.findFirst({
      where: { id: categoryId, organizationId },
    });
    if (!category) throw new Error("Category not found");

    await prisma.blogCategory.delete({ where: { id: categoryId } });

    await auditService.log({
      action: "DELETED",
      entity: "BlogCategory",
      entityId: categoryId,
      organizationId,
      userId,
    });
  },

  // ── Tags ──────────────────────────────────────────────────────────────────
  async createTag(
    input: CreateBlogTagInput,
    organizationId: string,
    userId: string,
  ) {
    const existing = await prisma.blogTag.findUnique({
      where: { organizationId_slug: { organizationId, slug: input.slug } },
    });
    if (existing) throw new Error("A tag with this slug already exists");

    const tag = await prisma.blogTag.create({
      data: { ...input, organizationId },
    });

    await auditService.log({
      action: "CREATED",
      entity: "BlogTag",
      entityId: tag.id,
      organizationId,
      userId,
    });

    return tag;
  },

  async getTags(organizationId: string) {
    return prisma.blogTag.findMany({
      where: { organizationId },
      include: { _count: { select: { posts: true } } },
      orderBy: { name: "asc" },
    });
  },

  async deleteTag(tagId: string, organizationId: string, userId: string) {
    const tag = await prisma.blogTag.findFirst({
      where: { id: tagId, organizationId },
    });
    if (!tag) throw new Error("Tag not found");

    await prisma.blogTag.delete({ where: { id: tagId } });

    await auditService.log({
      action: "DELETED",
      entity: "BlogTag",
      entityId: tagId,
      organizationId,
      userId,
    });
  },

  async updateTag(
    tagId: string,
    input: { name?: string; slug?: string },
    organizationId: string,
    userId: string,
  ) {
    const tag = await prisma.blogTag.findFirst({
      where: { id: tagId, organizationId },
    });
    if (!tag) throw new Error("Tag not found");

    const updated = await prisma.blogTag.update({
      where: { id: tagId },
      data: { ...input },
    });

    await auditService.log({
      action: "UPDATED",
      entity: "BlogTag",
      entityId: tagId,
      organizationId,
      userId,
    });

    return updated;
  },

  // ── Posts ─────────────────────────────────────────────────────────────────
  async createPost(
    input: CreateBlogPostInput,
    organizationId: string,
    userId: string,
  ) {
    const slug =
      input.slug ||
      input.title
        .toLowerCase()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .slice(0, 80) +
        "-" +
        Date.now().toString(36);

    const existing = await prisma.blogPost.findUnique({
      where: { organizationId_slug: { organizationId, slug } },
    });
    if (existing) throw new Error("A post with this slug already exists");

    const {
      tagIds,
      categoryId,
      coverImage,
      metaTitle,
      metaDescription,
      metaKeywords,
      ...postData
    } = input as any;

    const post = await prisma.blogPost.create({
      data: {
        ...postData,
        slug,
        categoryId: categoryId || undefined,
        coverImage: coverImage || undefined,
        metaTitle: metaTitle || undefined,
        metaDescription: metaDescription || undefined,
        metaKeywords: metaKeywords || undefined,
        organizationId,
        authorId: userId,
        publishedAt: input.status === "PUBLISHED" ? new Date() : undefined,
        tags: tagIds
          ? { create: tagIds.map((tagId: string) => ({ tagId })) }
          : undefined,
      },
      include: {
        author: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatarUrl: true,
          },
        },
        category: true,
        tags: { include: { tag: true } },
      },
    });

    await auditService.log({
      action: "CREATED",
      entity: "BlogPost",
      entityId: post.id,
      organizationId,
      userId,
      metadata: { title: post.title, status: post.status },
    });

    return post;
  },

  async getPosts(
    organizationId: string,
    query: BlogPostQueryInput,
    isAuthenticated: boolean = false,
  ) {
    const {
      status,
      categoryId,
      tagId,
      isFeatured,
      isPinned,
      isInternal,
      search,
      page,
      limit,
    } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.BlogPostWhereInput = {
      organizationId,
      // Public users only see published, non-internal posts
      ...(!isAuthenticated && {
        status: "PUBLISHED",
        isInternal: false,
      }),
      ...(status && isAuthenticated && { status }),
      ...(categoryId && { categoryId }),
      ...(isFeatured !== undefined && { isFeatured }),
      ...(isPinned !== undefined && { isPinned }),
      ...(isInternal !== undefined && isAuthenticated && { isInternal }),
      ...(tagId && { tags: { some: { tagId } } }),
      ...(search && {
        OR: [
          { title: { contains: search, mode: "insensitive" } },
          { excerpt: { contains: search, mode: "insensitive" } },
          { content: { contains: search, mode: "insensitive" } },
        ],
      }),
    };

    const [posts, total] = await prisma.$transaction([
      prisma.blogPost.findMany({
        where,
        orderBy: [
          { isPinned: "desc" },
          { publishedAt: "desc" },
          { createdAt: "desc" },
        ],
        skip,
        take: limit,
        include: {
          author: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              avatarUrl: true,
            },
          },
          category: true,
          tags: { include: { tag: true } },
          _count: { select: { comments: true } },
        },
      }),
      prisma.blogPost.count({ where }),
    ]);

    return {
      posts,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  },

  async getPost(
    slug: string,
    organizationId: string,
    isAuthenticated: boolean = false,
  ) {
    const post = await prisma.blogPost.findUnique({
      where: { organizationId_slug: { organizationId, slug } },
      include: {
        author: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatarUrl: true,
          },
        },
        category: true,
        tags: { include: { tag: true } },
        comments: {
          where: { status: "APPROVED", parentId: null },
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                avatarUrl: true,
              },
            },
            replies: {
              where: { status: "APPROVED" },
              include: {
                user: {
                  select: {
                    id: true,
                    firstName: true,
                    lastName: true,
                    avatarUrl: true,
                  },
                },
              },
            },
          },
          orderBy: { createdAt: "desc" },
        },
      },
    });

    if (!post) throw new Error("Post not found");

    // Block public access to internal or unpublished posts
    if (!isAuthenticated && (post.isInternal || post.status !== "PUBLISHED")) {
      throw new Error("Post not found");
    }

    // Increment view count
    await prisma.blogPost.update({
      where: { id: post.id },
      data: { viewCount: { increment: 1 } },
    });

    return post;
  },

  async updatePost(
    postId: string,
    input: UpdateBlogPostInput,
    organizationId: string,
    userId: string,
  ) {
    const post = await prisma.blogPost.findFirst({
      where: { id: postId, organizationId },
    });
    if (!post) throw new Error("Post not found");

    const {
      tagIds,
      categoryId,
      coverImage,
      metaTitle,
      metaDescription,
      metaKeywords,
      ...postData
    } = input as any;

    // If publishing for the first time set publishedAt
    const publishedAt =
      input.status === "PUBLISHED" && !post.publishedAt
        ? new Date()
        : post.publishedAt;

    const updated = await prisma.$transaction(async (tx) => {
      // Replace tags if provided
      if (tagIds !== undefined) {
        await tx.blogPostTag.deleteMany({ where: { postId } });
        if (tagIds.length > 0) {
          await tx.blogPostTag.createMany({
            data: tagIds.map((tagId: string) => ({ postId, tagId })),
          });
        }
      }

      return tx.blogPost.update({
        where: { id: postId },
        data: {
          ...postData,
          categoryId: categoryId || undefined,
          coverImage: coverImage || undefined,
          metaTitle: metaTitle || undefined,
          metaDescription: metaDescription || undefined,
          metaKeywords: metaKeywords || undefined,
          publishedAt,
        },
        include: {
          author: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              avatarUrl: true,
            },
          },
          category: true,
          tags: { include: { tag: true } },
        },
      });
    });

    await auditService.log({
      action: "UPDATED",
      entity: "BlogPost",
      entityId: postId,
      organizationId,
      userId,
      metadata: { status: input.status },
    });

    return updated;
  },

  async deletePost(postId: string, organizationId: string, userId: string) {
    const post = await prisma.blogPost.findFirst({
      where: { id: postId, organizationId },
    });
    if (!post) throw new Error("Post not found");

    await prisma.blogPost.delete({ where: { id: postId } });

    await auditService.log({
      action: "DELETED",
      entity: "BlogPost",
      entityId: postId,
      organizationId,
      userId,
    });
  },

  // ── Comments ──────────────────────────────────────────────────────────────
  async createComment(
    postId: string,
    input: CreateCommentInput,
    organizationId: string,
    userId?: string,
  ) {
    const post = await prisma.blogPost.findFirst({
      where: { id: postId, organizationId, status: "PUBLISHED" },
    });
    if (!post) throw new Error("Post not found");

    // Guest commenters must provide name and email
    if (!userId && (!input.guestName || !input.guestEmail)) {
      throw new Error("Name and email are required for guest comments");
    }

    return prisma.blogComment.create({
      data: {
        postId,
        content: input.content,
        guestName: input.guestName,
        guestEmail: input.guestEmail,
        parentId: input.parentId,
        userId,
        // Auto-approve comments from logged-in users
        status: userId ? "APPROVED" : "PENDING",
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatarUrl: true,
          },
        },
      },
    });
  },

  async getComments(
    postId: string,
    organizationId: string,
    includeAll: boolean = false,
  ) {
    const post = await prisma.blogPost.findFirst({
      where: { id: postId, organizationId },
    });
    if (!post) throw new Error("Post not found");

    return prisma.blogComment.findMany({
      where: {
        postId,
        parentId: null, // top-level only, replies are nested
        ...(!includeAll && { status: "APPROVED" }),
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            avatarUrl: true,
          },
        },
        replies: {
          where: includeAll ? {} : { status: "APPROVED" },
          include: {
            user: {
              select: {
                id: true,
                firstName: true,
                lastName: true,
                avatarUrl: true,
              },
            },
          },
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: { createdAt: "desc" },
    });
  },

  async updateCommentStatus(
    commentId: string,
    input: UpdateCommentStatusInput,
    organizationId: string,
    userId: string,
  ) {
    const comment = await prisma.blogComment.findFirst({
      where: { id: commentId, post: { organizationId } },
    });
    if (!comment) throw new Error("Comment not found");

    const updated = await prisma.blogComment.update({
      where: { id: commentId },
      data: { status: input.status },
    });

    await auditService.log({
      action: "UPDATED",
      entity: "BlogComment",
      entityId: commentId,
      organizationId,
      userId,
      metadata: { status: input.status },
    });

    return updated;
  },

  async deleteComment(
    commentId: string,
    organizationId: string,
    userId: string,
  ) {
    const comment = await prisma.blogComment.findFirst({
      where: { id: commentId, post: { organizationId } },
    });
    if (!comment) throw new Error("Comment not found");

    await prisma.blogComment.delete({ where: { id: commentId } });

    await auditService.log({
      action: "DELETED",
      entity: "BlogComment",
      entityId: commentId,
      organizationId,
      userId,
    });
  },

  // ── Newsletter ────────────────────────────────────────────────────────────
  async subscribe(input: SubscribeNewsletterInput, organizationId: string) {
    const existing = await prisma.newsletterSubscriber.findUnique({
      where: { organizationId_email: { organizationId, email: input.email } },
    });

    if (existing) {
      if (existing.isActive)
        throw new Error("This email is already subscribed");

      // Re-subscribe
      const confirmToken = crypto.randomBytes(32).toString("hex");
      const unsubscribeToken = crypto.randomBytes(32).toString("hex");

      return prisma.newsletterSubscriber.update({
        where: { id: existing.id },
        data: {
          isActive: true,
          isConfirmed: false,
          confirmToken,
          unsubscribeToken,
          unsubscribedAt: null,
          subscribedAt: new Date(),
        },
      });
    }

    const confirmToken = crypto.randomBytes(32).toString("hex");
    const unsubscribeToken = crypto.randomBytes(32).toString("hex");

    const subscriber = await prisma.newsletterSubscriber.create({
      data: {
        organizationId,
        email: input.email,
        firstName: input.firstName,
        confirmToken,
        unsubscribeToken,
      },
    });

    // TODO: Send confirmation email with confirmToken
    // await emailService.sendConfirmation(subscriber.email, confirmToken);

    return subscriber;
  },

  async confirmSubscription(confirmToken: string) {
    const subscriber = await prisma.newsletterSubscriber.findUnique({
      where: { confirmToken },
    });

    if (!subscriber) throw new Error("Invalid confirmation token");
    if (subscriber.isConfirmed) throw new Error("Email already confirmed");

    return prisma.newsletterSubscriber.update({
      where: { id: subscriber.id },
      data: {
        isConfirmed: true,
        confirmedAt: new Date(),
        confirmToken: null,
      },
    });
  },

  async unsubscribe(unsubscribeToken: string) {
    const subscriber = await prisma.newsletterSubscriber.findUnique({
      where: { unsubscribeToken },
    });

    if (!subscriber) throw new Error("Invalid unsubscribe token");

    return prisma.newsletterSubscriber.update({
      where: { id: subscriber.id },
      data: {
        isActive: false,
        unsubscribedAt: new Date(),
      },
    });
  },

  async getSubscribers(
    organizationId: string,
    page: number = 1,
    limit: number = 20,
  ) {
    const skip = (page - 1) * limit;

    const [subscribers, total] = await prisma.$transaction([
      prisma.newsletterSubscriber.findMany({
        where: { organizationId, isActive: true, isConfirmed: true },
        orderBy: { subscribedAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.newsletterSubscriber.count({
        where: { organizationId, isActive: true, isConfirmed: true },
      }),
    ]);

    return {
      subscribers,
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
    };
  },

  // ── Blog Analytics ────────────────────────────────────────────────────────
  async getBlogStats(organizationId?: string) {
    const where = organizationId ? ({ organizationId } as const) : {};
    const postWhere = organizationId ? ({ organizationId } as const) : {};

    const [
      totalPosts,
      publishedPosts,
      draftPosts,
      totalComments,
      pendingComments,
      totalSubscribers,
      topPosts,
    ] = await Promise.all([
      prisma.blogPost.count({ where: postWhere }),
      prisma.blogPost.count({ where: { ...postWhere, status: "PUBLISHED" } }),
      prisma.blogPost.count({ where: { ...postWhere, status: "DRAFT" } }),
      // All comments
      prisma.blogComment.count({
        where: organizationId ? { post: { organizationId } } : {},
      }),
      // Pending comments
      prisma.blogComment.count({
        where: {
          status: "PENDING",
          ...(organizationId ? { post: { organizationId } } : ({} as any)),
        },
      }),
      prisma.newsletterSubscriber.count({
        where: { ...where, isActive: true, isConfirmed: true },
      }),
      prisma.blogPost.findMany({
        where: { ...postWhere, status: "PUBLISHED" },
        orderBy: { viewCount: "desc" },
        take: 5,
        select: {
          id: true,
          title: true,
          slug: true,
          viewCount: true,
          publishedAt: true,
        },
      }),
    ]);

    return {
      totalPosts,
      publishedPosts,
      draftPosts,
      totalComments,
      pendingComments,
      totalSubscribers,
      topPosts,
    };
  },
};
