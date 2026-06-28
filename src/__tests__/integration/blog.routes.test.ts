import request from "supertest";
import app from "../../app";
import { prisma } from "@lib/prisma";
import {
    createTestUser, createTestOrg, createTestMember,
    getAccessToken, cleanupTestData
} from "../helpers";

let ownerToken:  string;
let adminToken:  string;
let memberToken: string;
let noOrgToken:  string;
let otherToken:  string;
let orgSlug:     string;
let otherOrgSlug: string;
let userId:      string;
let orgId:       string;
let otherOrgId:  string;
let otherUserId: string;

beforeEach(async () => {
    await cleanupTestData();

    const ownerUser  = await createTestUser({ email: "blog-owner@test.com" });
    const adminUser  = await createTestUser({ email: "blog-admin@test.com" });
    const memberUser = await createTestUser({ email: "blog-member@test.com" });
    const noOrgUser  = await createTestUser({ email: "blog-noorg@test.com" });
    const otherUser  = await createTestUser({ email: "blog-other@test.com" });

    const org      = await createTestOrg();
    const otherOrg = await createTestOrg();

    await createTestMember(org.id, ownerUser.id, "OWNER");
    await createTestMember(org.id, adminUser.id, "ADMIN");
    await createTestMember(org.id, memberUser.id, "MEMBER");
    await createTestMember(otherOrg.id, otherUser.id, "OWNER");

    ownerToken  = getAccessToken(ownerUser.id, ownerUser.email);
    adminToken  = getAccessToken(adminUser.id, adminUser.email);
    memberToken = getAccessToken(memberUser.id, memberUser.email);
    noOrgToken  = getAccessToken(noOrgUser.id, noOrgUser.email);
    otherToken  = getAccessToken(otherUser.id, otherUser.email);

    orgSlug      = org.slug;
    otherOrgSlug = otherOrg.slug;
    userId       = ownerUser.id;
    orgId        = org.id;
    otherOrgId   = otherOrg.id;
    otherUserId  = otherUser.id;
});

afterAll(async () => await cleanupTestData());

// ── Helpers ─────────────────────────────────────────────────────────────────

async function createBlogCategory(orgId: string, name?: string) {
    return prisma.blogCategory.create({
        data: {
            organizationId: orgId,
            name: name ?? `Category-${Date.now()}`,
            slug: `cat-${Date.now()}`,
        },
    });
}

async function createBlogTag(orgId: string, name?: string) {
    return prisma.blogTag.create({
        data: {
            organizationId: orgId,
            name: name ?? `Tag-${Date.now()}`,
            slug: `tag-${Date.now()}`,
        },
    });
}

async function createBlogPost(
    orgId: string,
    authorId: string,
    overrides: Partial<{
        title: string;
        slug: string;
        content: string;
        status: string;
        isInternal: boolean;
        categoryId: string;
    }> = {}
) {
    return prisma.blogPost.create({
        data: {
            organizationId: orgId,
            authorId,
            title:   overrides.title   ?? `Post-${Date.now()}`,
            slug:    overrides.slug    ?? `post-${Date.now()}`,
            content: overrides.content ?? "This is the post content.",
            status:  (overrides.status ?? "PUBLISHED") as any,
            isInternal: overrides.isInternal ?? false,
            categoryId: overrides.categoryId,
        },
    });
}

async function createBlogComment(
    postId: string,
    overrides: Partial<{
        content: string;
        status: string;
        guestName: string;
        guestEmail: string;
        userId: string;
    }> = {}
) {
    return prisma.blogComment.create({
        data: {
            postId,
            content:   overrides.content   ?? "Great post!",
            status:    (overrides.status   ?? "PENDING") as any,
            guestName: overrides.guestName ?? "Guest User",
            guestEmail: overrides.guestEmail ?? "guest@test.com",
            userId:    overrides.userId,
        },
    });
}

async function createNewsletterSubscriber(
    orgId: string,
    email?: string
) {
    return prisma.newsletterSubscriber.create({
        data: {
            organizationId: orgId,
            email:           email ?? `sub-${Date.now()}@test.com`,
            unsubscribeToken: `unsub-${Date.now()}`,
        },
    });
}

// ═══════════════════════════════════════════════════════════════════════════
//  PUBLIC BLOG ROUTES  (/api/v1/public/blog)
// ═══════════════════════════════════════════════════════════════════════════

// ──────────────────────────────────────────────────────────────────────────
//  GET /api/v1/public/blog/org/:orgId/posts
// ──────────────────────────────────────────────────────────────────────────
describe("GET /api/v1/public/blog/org/:orgId/posts", () => {

    it("should return published posts without auth", async () => {
        await createBlogPost(orgId, userId, { title: "Public Post", status: "PUBLISHED" });

        const res = await request(app)
            .get(`/api/v1/public/blog/org/${orgId}/posts`);

        expect(res.status).toBe(200);
        expect(Array.isArray(res.body.data)).toBe(true);
    });

    it("should not return draft posts on the public endpoint", async () => {
        await createBlogPost(orgId, userId, { title: "Draft Post", status: "DRAFT" });

        const res = await request(app)
            .get(`/api/v1/public/blog/org/${orgId}/posts`);

        expect(res.status).toBe(200);
        expect(res.body.data.every((p: any) => p.status !== "DRAFT")).toBe(true);
    });

    it("should return a single post by slug", async () => {
        const post = await createBlogPost(orgId, userId, { slug: "my-unique-slug" });

        const res = await request(app)
            .get(`/api/v1/public/blog/org/${orgId}/posts/${post.slug}`);

        expect(res.status).toBe(200);
        expect(res.body.data.title).toBe(post.title);
    });
});

// ──────────────────────────────────────────────────────────────────────────
//  POST /api/v1/public/blog/org/:orgId/posts/:postId/comments
// ──────────────────────────────────────────────────────────────────────────
describe("POST /api/v1/public/blog/org/:orgId/posts/:postId/comments", () => {

    it("should allow a guest to post a comment", async () => {
        const post = await createBlogPost(orgId, userId);

        const res = await request(app)
            .post(`/api/v1/public/blog/org/${orgId}/posts/${post.id}/comments`)
            .send({
                content:   "Nice article!",
                guestName: "Jane Doe",
                guestEmail: "jane@example.com",
            });

        expect([200, 201]).toContain(res.status);
    });

    it("should require guest name and email for unauthenticated comments", async () => {
        const post = await createBlogPost(orgId, userId);

        const res = await request(app)
            .post(`/api/v1/public/blog/org/${orgId}/posts/${post.id}/comments`)
            .send({ content: "Missing name and email" });

        // Validation should fail
        expect([400, 422]).toContain(res.status);
    });
});

// ──────────────────────────────────────────────────────────────────────────
//  POST /api/v1/public/blog/org/:orgId/newsletter/subscribe
// ──────────────────────────────────────────────────────────────────────────
describe("POST /api/v1/public/blog/org/:orgId/newsletter/subscribe", () => {

    it("should subscribe a new email", async () => {
        const res = await request(app)
            .post(`/api/v1/public/blog/org/${orgId}/newsletter/subscribe`)
            .send({ email: `new-sub-${Date.now()}@test.com` });

        expect([200, 201]).toContain(res.status);
    });

    it("should return 400 for invalid email", async () => {
        const res = await request(app)
            .post(`/api/v1/public/blog/org/${orgId}/newsletter/subscribe`)
            .send({ email: "not-an-email" });

        expect(res.status).toBe(400);
    });
});

// ═══════════════════════════════════════════════════════════════════════════
//  INTERNAL BLOG ROUTES  (/api/v1/internal/blog)
// ═══════════════════════════════════════════════════════════════════════════

// ──────────────────────────────────────────────────────────────────────────
//  CATEGORIES
// ──────────────────────────────────────────────────────────────────────────
describe("GET /api/v1/internal/blog/:slug/categories", () => {

    it("should list categories for org members", async () => {
        await createBlogCategory(orgId, "Tech");

        const res = await request(app)
            .get(`/api/v1/internal/blog/${orgSlug}/categories`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(200);
        expect(Array.isArray(res.body.data)).toBe(true);
    });

    it("should return 401 without auth token", async () => {
        const res = await request(app)
            .get(`/api/v1/internal/blog/${orgSlug}/categories`);

        expect(res.status).toBe(401);
    });
});

describe("POST /api/v1/internal/blog/:slug/categories", () => {

    it("should create a category (OWNER/ADMIN only)", async () => {
        const res = await request(app)
            .post(`/api/v1/internal/blog/${orgSlug}/categories`)
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({ name: "Technology", slug: "tech" });

        expect(res.status).toBe(201);
        expect(res.body.data.name).toBe("Technology");
    });

    it("should return 403 for MEMBER role", async () => {
        const res = await request(app)
            .post(`/api/v1/internal/blog/${orgSlug}/categories`)
            .set("Authorization", `Bearer ${memberToken}`)
            .send({ name: "Blocked", slug: "blocked" });

        expect(res.status).toBe(403);
    });

    it("should return 401 without auth", async () => {
        const res = await request(app)
            .post(`/api/v1/internal/blog/${orgSlug}/categories`)
            .send({ name: "No Auth", slug: "no-auth" });

        expect(res.status).toBe(401);
    });
});

describe("PATCH /api/v1/internal/blog/:slug/categories/:categoryId", () => {

    it("should update a category (OWNER/ADMIN only)", async () => {
        const cat = await createBlogCategory(orgId, "Original");

        const res = await request(app)
            .patch(`/api/v1/internal/blog/${orgSlug}/categories/${cat.id}`)
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({ name: "Updated Category" });

        expect(res.status).toBe(200);
    });

    it("should return 403 for MEMBER role", async () => {
        const cat = await createBlogCategory(orgId);

        const res = await request(app)
            .patch(`/api/v1/internal/blog/${orgSlug}/categories/${cat.id}`)
            .set("Authorization", `Bearer ${memberToken}`)
            .send({ name: "Hacked" });

        expect(res.status).toBe(403);
    });
});

describe("DELETE /api/v1/internal/blog/:slug/categories/:categoryId", () => {

    it("should delete a category (OWNER/ADMIN only)", async () => {
        const cat = await createBlogCategory(orgId);

        const res = await request(app)
            .delete(`/api/v1/internal/blog/${orgSlug}/categories/${cat.id}`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(200);
    });
});

// ──────────────────────────────────────────────────────────────────────────
//  TAGS
// ──────────────────────────────────────────────────────────────────────────
describe("GET /api/v1/internal/blog/:slug/tags", () => {

    it("should list tags for org members", async () => {
        await createBlogTag(orgId, "JavaScript");

        const res = await request(app)
            .get(`/api/v1/internal/blog/${orgSlug}/tags`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(200);
        expect(Array.isArray(res.body.data)).toBe(true);
    });
});

describe("POST /api/v1/internal/blog/:slug/tags", () => {

    it("should create a tag (OWNER/ADMIN only)", async () => {
        const res = await request(app)
            .post(`/api/v1/internal/blog/${orgSlug}/tags`)
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({ name: "TypeScript", slug: "typescript" });

        expect([200, 201]).toContain(res.status);
    });

    it("should return 403 for MEMBER role", async () => {
        const res = await request(app)
            .post(`/api/v1/internal/blog/${orgSlug}/tags`)
            .set("Authorization", `Bearer ${memberToken}`)
            .send({ name: "Hacked", slug: "hacked" });

        expect(res.status).toBe(403);
    });
});

describe("DELETE /api/v1/internal/blog/:slug/tags/:tagId", () => {

    it("should delete a tag (OWNER/ADMIN only)", async () => {
        const tag = await createBlogTag(orgId);

        const res = await request(app)
            .delete(`/api/v1/internal/blog/${orgSlug}/tags/${tag.id}`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(200);
    });
});

// ──────────────────────────────────────────────────────────────────────────
//  POSTS  (internal CRUD)
// ──────────────────────────────────────────────────────────────────────────
describe("GET /api/v1/internal/blog/:slug/posts", () => {

    it("should return posts visible to org members", async () => {
        await createBlogPost(orgId, userId);
        await createBlogPost(orgId, userId, { title: "Draft", status: "DRAFT" });

        const res = await request(app)
            .get(`/api/v1/internal/blog/${orgSlug}/posts`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(200);
        expect(Array.isArray(res.body.data)).toBe(true);
    });

    it("should return 401 without auth", async () => {
        const res = await request(app)
            .get(`/api/v1/internal/blog/${orgSlug}/posts`);

        expect(res.status).toBe(401);
    });
});

describe("POST /api/v1/internal/blog/:slug/posts", () => {

    it("should create a blog post (OWNER/ADMIN only)", async () => {
        const cat = await createBlogCategory(orgId);

        const res = await request(app)
            .post(`/api/v1/internal/blog/${orgSlug}/posts`)
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({
                title:      "My New Post",
                slug:       `my-new-post-${Date.now()}`,
                content:    "Full content here.",
                categoryId: cat.id,
                status:     "PUBLISHED",
            });

        expect(res.status).toBe(201);
        expect(res.body.data.title).toBe("My New Post");
    });

    it("should return 403 for MEMBER role", async () => {
        const res = await request(app)
            .post(`/api/v1/internal/blog/${orgSlug}/posts`)
            .set("Authorization", `Bearer ${memberToken}`)
            .send({
                title:   "Not Allowed",
                slug:    `not-allowed-${Date.now()}`,
                content: "Nope",
            });

        expect(res.status).toBe(403);
    });
});

describe("PATCH /api/v1/internal/blog/:slug/posts/:postId", () => {

    it("should update a blog post (OWNER/ADMIN only)", async () => {
        const post = await createBlogPost(orgId, userId);

        const res = await request(app)
            .patch(`/api/v1/internal/blog/${orgSlug}/posts/${post.id}`)
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({ title: "Updated Title" });

        expect(res.status).toBe(200);
    });

    it("should return 403 for MEMBER role", async () => {
        const post = await createBlogPost(orgId, userId);

        const res = await request(app)
            .patch(`/api/v1/internal/blog/${orgSlug}/posts/${post.id}`)
            .set("Authorization", `Bearer ${memberToken}`)
            .send({ title: "Hacked Title" });

        expect(res.status).toBe(403);
    });
});

describe("DELETE /api/v1/internal/blog/:slug/posts/:postId", () => {

    it("should delete a blog post (OWNER/ADMIN only)", async () => {
        const post = await createBlogPost(orgId, userId);

        const res = await request(app)
            .delete(`/api/v1/internal/blog/${orgSlug}/posts/${post.id}`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(200);
    });
});

// ──────────────────────────────────────────────────────────────────────────
//  COMMENTS  (moderation)
// ──────────────────────────────────────────────────────────────────────────
describe("PATCH /api/v1/internal/blog/:slug/comments/:commentId/status", () => {

    it("should moderate a comment (OWNER/ADMIN only)", async () => {
        const post = await createBlogPost(orgId, userId);
        const comment = await createBlogComment(post.id, { status: "PENDING" });

        const res = await request(app)
            .patch(`/api/v1/internal/blog/${orgSlug}/comments/${comment.id}/status`)
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({ status: "APPROVED" });

        expect(res.status).toBe(200);
    });

    it("should return 403 for MEMBER role", async () => {
        const post = await createBlogPost(orgId, userId);
        const comment = await createBlogComment(post.id);

        const res = await request(app)
            .patch(`/api/v1/internal/blog/${orgSlug}/comments/${comment.id}/status`)
            .set("Authorization", `Bearer ${memberToken}`)
            .send({ status: "APPROVED" });

        expect(res.status).toBe(403);
    });
});

describe("DELETE /api/v1/internal/blog/:slug/comments/:commentId", () => {

    it("should delete a comment (OWNER/ADMIN only)", async () => {
        const post = await createBlogPost(orgId, userId);
        const comment = await createBlogComment(post.id);

        const res = await request(app)
            .delete(`/api/v1/internal/blog/${orgSlug}/comments/${comment.id}`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(200);
    });
});

// ──────────────────────────────────────────────────────────────────────────
//  NEWSLETTER (admin view)
// ──────────────────────────────────────────────────────────────────────────
describe("GET /api/v1/internal/blog/:slug/newsletter/subscribers", () => {

    it("should list subscribers (OWNER/ADMIN only)", async () => {
        await createNewsletterSubscriber(orgId, "sub1@test.com");

        const res = await request(app)
            .get(`/api/v1/internal/blog/${orgSlug}/newsletter/subscribers`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(200);
        expect(Array.isArray(res.body.data)).toBe(true);
    });

    it("should return 403 for MEMBER role", async () => {
        const res = await request(app)
            .get(`/api/v1/internal/blog/${orgSlug}/newsletter/subscribers`)
            .set("Authorization", `Bearer ${memberToken}`);

        expect(res.status).toBe(403);
    });
});

// ═══════════════════════════════════════════════════════════════════════════
//  ORG ISOLATION
// ═══════════════════════════════════════════════════════════════════════════
describe("Org Isolation", () => {

    it("should not allow accessing another org's categories", async () => {
        await createBlogCategory(orgId);

        const res = await request(app)
            .get(`/api/v1/internal/blog/${otherOrgSlug}/categories`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(403);
    });

    it("should not allow creating a post in another org", async () => {
        const res = await request(app)
            .post(`/api/v1/internal/blog/${otherOrgSlug}/posts`)
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({
                title:   "Cross-org Post",
                slug:    `cross-${Date.now()}`,
                content: "Should fail",
            });

        expect(res.status).toBe(403);
    });

    it("should not allow viewing another org's posts", async () => {
        await createBlogPost(otherOrgId, otherUserId);

        const res = await request(app)
            .get(`/api/v1/internal/blog/${orgSlug}/posts`)
            .set("Authorization", `Bearer ${ownerToken}`);

        // Should return zero posts from the other org
        expect(res.status).toBe(200);
        if (res.body.data.length > 0) {
            // If there are any posts, they should all belong to orgId
            const allBelongToOrg = res.body.data.every(
                (p: any) => p.organizationId === orgId
            );
            expect(allBelongToOrg).toBe(true);
        }
    });

    it("should not allow commenting on another org's post via internal routes", async () => {
        const post = await createBlogPost(otherOrgId, otherUserId);

        const res = await request(app)
            .post(`/api/v1/internal/blog/${orgSlug}/posts/${post.id}/comments`)
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({ content: "Cross-org comment" });

        expect(res.status).toBe(403);
    });
});

// ═══════════════════════════════════════════════════════════════════════════
//  AUTHENTICATION
// ═══════════════════════════════════════════════════════════════════════════
describe("Authentication checks", () => {

    it("should return 401 for all internal routes without auth", async () => {
        const endpoints = [
            { method: "get"  as const, path: `/api/v1/internal/blog/${orgSlug}/posts` },
            { method: "post"  as const, path: `/api/v1/internal/blog/${orgSlug}/posts` },
            { method: "get"  as const, path: `/api/v1/internal/blog/${orgSlug}/categories` },
            { method: "post"  as const, path: `/api/v1/internal/blog/${orgSlug}/categories` },
            { method: "get"  as const, path: `/api/v1/internal/blog/${orgSlug}/tags` },
        ];

        for (const ep of endpoints) {
            const res = await (request(app) as any)[ep.method](ep.path);
            expect(res.status).toBe(401);
        }
    });

    it("should return 403 for non-org users on internal routes", async () => {
        const res = await request(app)
            .get(`/api/v1/internal/blog/${orgSlug}/posts`)
            .set("Authorization", `Bearer ${noOrgToken}`);

        expect(res.status).toBe(403);
    });

    it("should return 200 on public blog routes without auth", async () => {
        const post = await createBlogPost(orgId, userId);

        const res = await request(app)
            .get(`/api/v1/public/blog/org/${orgId}/posts`);

        expect(res.status).toBe(200);
    });
});
