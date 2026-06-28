"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.blogService = void 0;
const crypto_1 = __importDefault(require("crypto"));
const prisma_1 = require("@lib/prisma");
const audit_service_1 = require("@v1/system/audit/audit.service");
exports.blogService = {
    // ── Categories ────────────────────────────────────────────────────────────
    async createCategory(input, organizationId, userId) {
        const existing = await prisma_1.prisma.blogCategory.findUnique({
            where: { organizationId_slug: { organizationId, slug: input.slug } },
        });
        if (existing)
            throw new Error("A category with this slug already exists");
        const category = await prisma_1.prisma.blogCategory.create({
            data: { ...input, organizationId },
        });
        await audit_service_1.auditService.log({
            action: "CREATED",
            entity: "BlogCategory",
            entityId: category.id,
            organizationId,
            userId,
        });
        return category;
    },
    async getCategories(organizationId) {
        return prisma_1.prisma.blogCategory.findMany({
            where: { organizationId },
            include: { _count: { select: { posts: true } } },
            orderBy: { name: "asc" },
        });
    },
    async updateCategory(categoryId, input, organizationId, userId) {
        const category = await prisma_1.prisma.blogCategory.findFirst({
            where: { id: categoryId, organizationId },
        });
        if (!category)
            throw new Error("Category not found");
        const updated = await prisma_1.prisma.blogCategory.update({
            where: { id: categoryId },
            data: input,
        });
        await audit_service_1.auditService.log({
            action: "UPDATED",
            entity: "BlogCategory",
            entityId: categoryId,
            organizationId,
            userId,
        });
        return updated;
    },
    async deleteCategory(categoryId, organizationId, userId) {
        const category = await prisma_1.prisma.blogCategory.findFirst({
            where: { id: categoryId, organizationId },
        });
        if (!category)
            throw new Error("Category not found");
        await prisma_1.prisma.blogCategory.delete({ where: { id: categoryId } });
        await audit_service_1.auditService.log({
            action: "DELETED",
            entity: "BlogCategory",
            entityId: categoryId,
            organizationId,
            userId,
        });
    },
    // ── Tags ──────────────────────────────────────────────────────────────────
    async createTag(input, organizationId, userId) {
        const existing = await prisma_1.prisma.blogTag.findUnique({
            where: { organizationId_slug: { organizationId, slug: input.slug } },
        });
        if (existing)
            throw new Error("A tag with this slug already exists");
        const tag = await prisma_1.prisma.blogTag.create({
            data: { ...input, organizationId },
        });
        await audit_service_1.auditService.log({
            action: "CREATED",
            entity: "BlogTag",
            entityId: tag.id,
            organizationId,
            userId,
        });
        return tag;
    },
    async getTags(organizationId) {
        return prisma_1.prisma.blogTag.findMany({
            where: { organizationId },
            include: { _count: { select: { posts: true } } },
            orderBy: { name: "asc" },
        });
    },
    async deleteTag(tagId, organizationId, userId) {
        const tag = await prisma_1.prisma.blogTag.findFirst({
            where: { id: tagId, organizationId },
        });
        if (!tag)
            throw new Error("Tag not found");
        await prisma_1.prisma.blogTag.delete({ where: { id: tagId } });
        await audit_service_1.auditService.log({
            action: "DELETED",
            entity: "BlogTag",
            entityId: tagId,
            organizationId,
            userId,
        });
    },
    // ── Posts ─────────────────────────────────────────────────────────────────
    async createPost(input, organizationId, userId) {
        const existing = await prisma_1.prisma.blogPost.findUnique({
            where: { organizationId_slug: { organizationId, slug: input.slug } },
        });
        if (existing)
            throw new Error("A post with this slug already exists");
        const { tagIds, ...postData } = input;
        const post = await prisma_1.prisma.blogPost.create({
            data: {
                ...postData,
                organizationId,
                authorId: userId,
                publishedAt: input.status === "PUBLISHED" ? new Date() : undefined,
                tags: tagIds
                    ? { create: tagIds.map((tagId) => ({ tagId })) }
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
        await audit_service_1.auditService.log({
            action: "CREATED",
            entity: "BlogPost",
            entityId: post.id,
            organizationId,
            userId,
            metadata: { title: post.title, status: post.status },
        });
        return post;
    },
    async getPosts(organizationId, query, isAuthenticated = false) {
        const { status, categoryId, tagId, isFeatured, isPinned, isInternal, search, page, limit, } = query;
        const skip = (page - 1) * limit;
        const where = {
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
        const [posts, total] = await prisma_1.prisma.$transaction([
            prisma_1.prisma.blogPost.findMany({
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
            prisma_1.prisma.blogPost.count({ where }),
        ]);
        return {
            posts,
            pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
        };
    },
    async getPost(slug, organizationId, isAuthenticated = false) {
        const post = await prisma_1.prisma.blogPost.findUnique({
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
        if (!post)
            throw new Error("Post not found");
        // Block public access to internal or unpublished posts
        if (!isAuthenticated && (post.isInternal || post.status !== "PUBLISHED")) {
            throw new Error("Post not found");
        }
        // Increment view count
        await prisma_1.prisma.blogPost.update({
            where: { id: post.id },
            data: { viewCount: { increment: 1 } },
        });
        return post;
    },
    async updatePost(postId, input, organizationId, userId) {
        const post = await prisma_1.prisma.blogPost.findFirst({
            where: { id: postId, organizationId },
        });
        if (!post)
            throw new Error("Post not found");
        const { tagIds, ...postData } = input;
        // If publishing for the first time set publishedAt
        const publishedAt = input.status === "PUBLISHED" && !post.publishedAt
            ? new Date()
            : post.publishedAt;
        const updated = await prisma_1.prisma.$transaction(async (tx) => {
            // Replace tags if provided
            if (tagIds !== undefined) {
                await tx.blogPostTag.deleteMany({ where: { postId } });
                if (tagIds.length > 0) {
                    await tx.blogPostTag.createMany({
                        data: tagIds.map((tagId) => ({ postId, tagId })),
                    });
                }
            }
            return tx.blogPost.update({
                where: { id: postId },
                data: { ...postData, publishedAt },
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
        await audit_service_1.auditService.log({
            action: "UPDATED",
            entity: "BlogPost",
            entityId: postId,
            organizationId,
            userId,
            metadata: { status: input.status },
        });
        return updated;
    },
    async deletePost(postId, organizationId, userId) {
        const post = await prisma_1.prisma.blogPost.findFirst({
            where: { id: postId, organizationId },
        });
        if (!post)
            throw new Error("Post not found");
        await prisma_1.prisma.blogPost.delete({ where: { id: postId } });
        await audit_service_1.auditService.log({
            action: "DELETED",
            entity: "BlogPost",
            entityId: postId,
            organizationId,
            userId,
        });
    },
    // ── Comments ──────────────────────────────────────────────────────────────
    async createComment(postId, input, organizationId, userId) {
        const post = await prisma_1.prisma.blogPost.findFirst({
            where: { id: postId, organizationId, status: "PUBLISHED" },
        });
        if (!post)
            throw new Error("Post not found");
        // Guest commenters must provide name and email
        if (!userId && (!input.guestName || !input.guestEmail)) {
            throw new Error("Name and email are required for guest comments");
        }
        return prisma_1.prisma.blogComment.create({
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
    async getComments(postId, organizationId, includeAll = false) {
        const post = await prisma_1.prisma.blogPost.findFirst({
            where: { id: postId, organizationId },
        });
        if (!post)
            throw new Error("Post not found");
        return prisma_1.prisma.blogComment.findMany({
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
    async updateCommentStatus(commentId, input, organizationId, userId) {
        const comment = await prisma_1.prisma.blogComment.findFirst({
            where: { id: commentId, post: { organizationId } },
        });
        if (!comment)
            throw new Error("Comment not found");
        const updated = await prisma_1.prisma.blogComment.update({
            where: { id: commentId },
            data: { status: input.status },
        });
        await audit_service_1.auditService.log({
            action: "UPDATED",
            entity: "BlogComment",
            entityId: commentId,
            organizationId,
            userId,
            metadata: { status: input.status },
        });
        return updated;
    },
    async deleteComment(commentId, organizationId, userId) {
        const comment = await prisma_1.prisma.blogComment.findFirst({
            where: { id: commentId, post: { organizationId } },
        });
        if (!comment)
            throw new Error("Comment not found");
        await prisma_1.prisma.blogComment.delete({ where: { id: commentId } });
        await audit_service_1.auditService.log({
            action: "DELETED",
            entity: "BlogComment",
            entityId: commentId,
            organizationId,
            userId,
        });
    },
    // ── Newsletter ────────────────────────────────────────────────────────────
    async subscribe(input, organizationId) {
        const existing = await prisma_1.prisma.newsletterSubscriber.findUnique({
            where: { organizationId_email: { organizationId, email: input.email } },
        });
        if (existing) {
            if (existing.isActive)
                throw new Error("This email is already subscribed");
            // Re-subscribe
            const confirmToken = crypto_1.default.randomBytes(32).toString("hex");
            const unsubscribeToken = crypto_1.default.randomBytes(32).toString("hex");
            return prisma_1.prisma.newsletterSubscriber.update({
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
        const confirmToken = crypto_1.default.randomBytes(32).toString("hex");
        const unsubscribeToken = crypto_1.default.randomBytes(32).toString("hex");
        const subscriber = await prisma_1.prisma.newsletterSubscriber.create({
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
    async confirmSubscription(confirmToken) {
        const subscriber = await prisma_1.prisma.newsletterSubscriber.findUnique({
            where: { confirmToken },
        });
        if (!subscriber)
            throw new Error("Invalid confirmation token");
        if (subscriber.isConfirmed)
            throw new Error("Email already confirmed");
        return prisma_1.prisma.newsletterSubscriber.update({
            where: { id: subscriber.id },
            data: {
                isConfirmed: true,
                confirmedAt: new Date(),
                confirmToken: null,
            },
        });
    },
    async unsubscribe(unsubscribeToken) {
        const subscriber = await prisma_1.prisma.newsletterSubscriber.findUnique({
            where: { unsubscribeToken },
        });
        if (!subscriber)
            throw new Error("Invalid unsubscribe token");
        return prisma_1.prisma.newsletterSubscriber.update({
            where: { id: subscriber.id },
            data: {
                isActive: false,
                unsubscribedAt: new Date(),
            },
        });
    },
    async getSubscribers(organizationId, page = 1, limit = 20) {
        const skip = (page - 1) * limit;
        const [subscribers, total] = await prisma_1.prisma.$transaction([
            prisma_1.prisma.newsletterSubscriber.findMany({
                where: { organizationId, isActive: true, isConfirmed: true },
                orderBy: { subscribedAt: "desc" },
                skip,
                take: limit,
            }),
            prisma_1.prisma.newsletterSubscriber.count({
                where: { organizationId, isActive: true, isConfirmed: true },
            }),
        ]);
        return {
            subscribers,
            pagination: { total, page, limit, totalPages: Math.ceil(total / limit) },
        };
    },
    // ── Blog Analytics ────────────────────────────────────────────────────────
    async getBlogStats(organizationId) {
        const where = organizationId ? { organizationId } : {};
        const postWhere = organizationId ? { organizationId } : {};
        const [totalPosts, publishedPosts, draftPosts, totalComments, pendingComments, totalSubscribers, topPosts,] = await Promise.all([
            prisma_1.prisma.blogPost.count({ where: postWhere }),
            prisma_1.prisma.blogPost.count({ where: { ...postWhere, status: "PUBLISHED" } }),
            prisma_1.prisma.blogPost.count({ where: { ...postWhere, status: "DRAFT" } }),
            // All comments
            prisma_1.prisma.blogComment.count({
                where: organizationId ? { post: { organizationId } } : {},
            }),
            // Pending comments
            prisma_1.prisma.blogComment.count({
                where: {
                    status: "PENDING",
                    ...(organizationId ? { post: { organizationId } } : {}),
                },
            }),
            prisma_1.prisma.newsletterSubscriber.count({
                where: { ...where, isActive: true, isConfirmed: true },
            }),
            prisma_1.prisma.blogPost.findMany({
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
