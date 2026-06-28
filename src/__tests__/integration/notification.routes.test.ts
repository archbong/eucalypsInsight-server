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
let viewerToken: string;
let noOrgToken:  string;
let orgSlug:     string;
let otherOrgSlug: string;
let otherToken:  string;
let userId:      string;
let otherUserId: string;
let orgId:       string;
let otherOrgId:  string;

beforeEach(async () => {
    await cleanupTestData();

    const ownerUser  = await createTestUser({ email: "notif-owner@test.com" });
    const adminUser  = await createTestUser({ email: "notif-admin@test.com" });
    const memberUser = await createTestUser({ email: "notif-member@test.com" });
    const viewerUser = await createTestUser({ email: "notif-viewer@test.com" });
    const noOrgUser  = await createTestUser({ email: "notif-noorg@test.com" });
    const otherUser  = await createTestUser({ email: "notif-other@test.com" });

    const org       = await createTestOrg();
    const otherOrg  = await createTestOrg();

    await createTestMember(org.id, ownerUser.id, "OWNER");
    await createTestMember(org.id, adminUser.id, "ADMIN");
    await createTestMember(org.id, memberUser.id, "MEMBER");
    await createTestMember(org.id, viewerUser.id, "VIEWER");
    await createTestMember(otherOrg.id, otherUser.id, "OWNER");

    ownerToken  = getAccessToken(ownerUser.id, ownerUser.email);
    adminToken  = getAccessToken(adminUser.id, adminUser.email);
    memberToken = getAccessToken(memberUser.id, memberUser.email);
    viewerToken = getAccessToken(viewerUser.id, viewerUser.email);
    noOrgToken  = getAccessToken(noOrgUser.id, noOrgUser.email);
    otherToken  = getAccessToken(otherUser.id, otherUser.email);

    orgSlug      = org.slug;
    otherOrgSlug = otherOrg.slug;
    userId       = ownerUser.id;
    otherUserId  = otherUser.id;
    orgId        = org.id;
    otherOrgId   = otherOrg.id;
});

afterAll(async () => await cleanupTestData());

// ── Helper: create a notification directly in the database ──────────────────
async function createNotification(
    orgId: string,
    userId: string,
    overrides: Partial<{
        type: string;
        title: string;
        message: string;
        isRead: boolean;
        isArchived: boolean;
        priority: string;
    }> = {}
) {
    return prisma.notification.create({
        data: {
            organizationId: orgId,
            userId,
            type:     (overrides.type     ?? "SYSTEM_ALERT") as any,
            title:    overrides.title     ?? "Test Notification",
            message:  overrides.message   ?? "This is a test notification",
            isRead:   overrides.isRead    ?? false,
            isArchived: overrides.isArchived ?? false,
            priority: (overrides.priority ?? "MEDIUM") as any,
        },
    });
}

// ── Helper: create a notification preference ─────────────────────────────────
async function createNotificationPreference(orgId: string, userId: string) {
    return prisma.notificationPreference.create({
        data: {
            organizationId: orgId,
            userId,
            event: "SYSTEM_ALERT",
            emailEnabled: true,
            inAppEnabled: true,
        },
    });
}

// ────────────────────────────────────────────────────────────────────────────
//  GET /api/v1/system/notifications/:slug
// ────────────────────────────────────────────────────────────────────────────
describe("GET /api/v1/system/notifications/:slug", () => {

    it("should return paginated notifications for the authenticated user", async () => {
        await createNotification(orgId, userId);
        await createNotification(orgId, userId, { title: "Second Notification" });

        const res = await request(app)
            .get(`/api/v1/system/notifications/${orgSlug}`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(Array.isArray(res.body.data.notifications)).toBe(true);
        expect(res.body.data.notifications.length).toBe(2);
    });

    it("should respect pagination query params", async () => {
        for (let i = 0; i < 5; i++) {
            await createNotification(orgId, userId, { title: `Notif-${i}` });
        }

        const res = await request(app)
            .get(`/api/v1/system/notifications/${orgSlug}?page=1&limit=3`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(200);
        expect(res.body.data.notifications.length).toBe(3);
    });

    it("should filter unread notifications", async () => {
        await createNotification(orgId, userId, { isRead: false });
        await createNotification(orgId, userId, { isRead: true, title: "Read notif" });

        const res = await request(app)
            .get(`/api/v1/system/notifications/${orgSlug}?unreadOnly=true`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(200);
        expect(res.body.data.notifications.every((n: any) => n.isRead === false)).toBe(true);
    });

    it("should return 401 without auth token", async () => {
        const res = await request(app)
            .get(`/api/v1/system/notifications/${orgSlug}`);

        expect(res.status).toBe(401);
    });

    it("should enforce org isolation", async () => {
        await createNotification(orgId, userId);

        const res = await request(app)
            .get(`/api/v1/system/notifications/${otherOrgSlug}`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(403);
    });

    it("should allow any org member (MEMBER, VIEWER) to list notifications", async () => {
        await createNotification(orgId, userId);

        const memberRes = await request(app)
            .get(`/api/v1/system/notifications/${orgSlug}`)
            .set("Authorization", `Bearer ${memberToken}`);

        expect(memberRes.status).toBe(200);

        const viewerRes = await request(app)
            .get(`/api/v1/system/notifications/${orgSlug}`)
            .set("Authorization", `Bearer ${viewerToken}`);

        expect(viewerRes.status).toBe(200);
    });
});

// ────────────────────────────────────────────────────────────────────────────
//  PATCH /api/v1/system/notifications/:slug/read
// ────────────────────────────────────────────────────────────────────────────
describe("PATCH /api/v1/system/notifications/:slug/read", () => {

    it("should mark a single notification as read", async () => {
        const notif = await createNotification(orgId, userId);

        const res = await request(app)
            .patch(`/api/v1/system/notifications/${orgSlug}/read`)
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({ notificationIds: [notif.id] });

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.count).toBe(1);

        const updated = await prisma.notification.findUnique({ where: { id: notif.id } });
        expect(updated?.isRead).toBe(true);
        expect(updated?.readAt).toBeDefined();
    });

    it("should mark all notifications as read when markAll is true", async () => {
        await createNotification(orgId, userId);
        await createNotification(orgId, userId, { title: "Second" });
        await createNotification(orgId, userId, { title: "Third" });

        const res = await request(app)
            .patch(`/api/v1/system/notifications/${orgSlug}/read`)
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({ markAll: true });

        expect(res.status).toBe(200);
        expect(res.body.data.count).toBe(3);
    });

    it("should return 400 when neither notificationIds nor markAll is provided", async () => {
        const res = await request(app)
            .patch(`/api/v1/system/notifications/${orgSlug}/read`)
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({});

        expect(res.status).toBe(400);
    });

    it("should return 401 without auth token", async () => {
        const res = await request(app)
            .patch(`/api/v1/system/notifications/${orgSlug}/read`)
            .send({ markAll: true });

        expect(res.status).toBe(401);
    });

    it("should enforce org isolation", async () => {
        const notif = await createNotification(otherOrgId, otherUserId);

        const res = await request(app)
            .patch(`/api/v1/system/notifications/${orgSlug}/read`)
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({ notificationIds: [notif.id] });

        // The notification isn't in this org, count should be 0
        expect(res.status).toBe(200);
        expect(res.body.data.count).toBe(0);
    });
});

// ────────────────────────────────────────────────────────────────────────────
//  PATCH /api/v1/system/notifications/:slug/read-all
// ────────────────────────────────────────────────────────────────────────────
describe("PATCH /api/v1/system/notifications/:slug/read-all", () => {

    it("should mark all unread notifications as read", async () => {
        await createNotification(orgId, userId);
        await createNotification(orgId, userId, { title: "Second" });

        const res = await request(app)
            .patch(`/api/v1/system/notifications/${orgSlug}/read-all`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(200);
        expect(res.body.data.count).toBe(2);
    });

    it("should return 401 without auth token", async () => {
        const res = await request(app)
            .patch(`/api/v1/system/notifications/${orgSlug}/read-all`);

        expect(res.status).toBe(401);
    });
});

// ────────────────────────────────────────────────────────────────────────────
//  PATCH /api/v1/system/notifications/:slug/archive
// ────────────────────────────────────────────────────────────────────────────
describe("PATCH /api/v1/system/notifications/:slug/archive", () => {

    it("should archive specified notifications", async () => {
        const notif1 = await createNotification(orgId, userId);
        const notif2 = await createNotification(orgId, userId, { title: "Second" });

        const res = await request(app)
            .patch(`/api/v1/system/notifications/${orgSlug}/archive`)
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({ notificationIds: [notif1.id, notif2.id] });

        expect(res.status).toBe(200);
        expect(res.body.data.count).toBe(2);

        const archived1 = await prisma.notification.findUnique({ where: { id: notif1.id } });
        expect(archived1?.isArchived).toBe(true);
    });

    it("should archive all notifications when archiveAll is true", async () => {
        await createNotification(orgId, userId);
        await createNotification(orgId, userId, { title: "Second" });
        await createNotification(orgId, userId, { title: "Third" });

        const res = await request(app)
            .patch(`/api/v1/system/notifications/${orgSlug}/archive`)
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({ archiveAll: true });

        expect(res.status).toBe(200);
        expect(res.body.data.count).toBe(3);
    });

    it("should return 401 without auth token", async () => {
        const res = await request(app)
            .patch(`/api/v1/system/notifications/${orgSlug}/archive`)
            .send({ archiveAll: true });

        expect(res.status).toBe(401);
    });
});

// ────────────────────────────────────────────────────────────────────────────
//  PATCH /api/v1/system/notifications/:slug/preferences
// ────────────────────────────────────────────────────────────────────────────
describe("PATCH /api/v1/system/notifications/:slug/preferences", () => {

    it("should update notification preferences", async () => {
        await createNotificationPreference(orgId, userId);

        const res = await request(app)
            .patch(`/api/v1/system/notifications/${orgSlug}/preferences`)
            .set("Authorization", `Bearer ${ownerToken}`)
            .send({
                email: { enabled: false, types: ["SYSTEM_ALERT"] },
            });

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
    });

    it("should return current preferences", async () => {
        await createNotificationPreference(orgId, userId);

        const res = await request(app)
            .get(`/api/v1/system/notifications/${orgSlug}/preferences`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
    });

    it("should return 401 without auth token", async () => {
        const res = await request(app)
            .get(`/api/v1/system/notifications/${orgSlug}/preferences`);

        expect(res.status).toBe(401);
    });

    it("should enforce org isolation for preferences", async () => {
        const res = await request(app)
            .get(`/api/v1/system/notifications/${otherOrgSlug}/preferences`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(403);
    });
});

// ────────────────────────────────────────────────────────────────────────────
//  GET /api/v1/system/notifications/:slug/stats
// ────────────────────────────────────────────────────────────────────────────
describe("GET /api/v1/system/notifications/:slug/stats", () => {

    it("should return notification statistics", async () => {
        await createNotification(orgId, userId);
        await createNotification(orgId, userId, { isRead: true, title: "Read" });

        const res = await request(app)
            .get(`/api/v1/system/notifications/${orgSlug}/stats`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data).toBeDefined();
    });

    it("should return 401 without auth token", async () => {
        const res = await request(app)
            .get(`/api/v1/system/notifications/${orgSlug}/stats`);

        expect(res.status).toBe(401);
    });
});

// ────────────────────────────────────────────────────────────────────────────
//  GET /api/v1/system/notifications/:slug/unread-count
// ────────────────────────────────────────────────────────────────────────────
describe("GET /api/v1/system/notifications/:slug/unread-count", () => {

    it("should return the unread notification count", async () => {
        await createNotification(orgId, userId);
        await createNotification(orgId, userId, { title: "Second" });

        const res = await request(app)
            .get(`/api/v1/system/notifications/${orgSlug}/unread-count`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.count).toBe(2);
    });

    it("should return 401 without auth token", async () => {
        const res = await request(app)
            .get(`/api/v1/system/notifications/${orgSlug}/unread-count`);

        expect(res.status).toBe(401);
    });
});

// ────────────────────────────────────────────────────────────────────────────
//  DELETE /api/v1/system/notifications/:slug/:notificationId
// ────────────────────────────────────────────────────────────────────────────
describe("DELETE /api/v1/system/notifications/:slug/:notificationId", () => {

    it("should delete a specific notification", async () => {
        const notif = await createNotification(orgId, userId);

        const res = await request(app)
            .delete(`/api/v1/system/notifications/${orgSlug}/${notif.id}`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);

        const deleted = await prisma.notification.findUnique({ where: { id: notif.id } });
        expect(deleted).toBeNull();
    });

    it("should return 401 without auth token", async () => {
        const res = await request(app)
            .delete(`/api/v1/system/notifications/${orgSlug}/some-id`);

        expect(res.status).toBe(401);
    });

    it("should enforce org isolation on delete", async () => {
        const notif = await createNotification(otherOrgId, otherUserId);

        const res = await request(app)
            .delete(`/api/v1/system/notifications/${orgSlug}/${notif.id}`)
            .set("Authorization", `Bearer ${ownerToken}`);

        // The notification isn't in this user's org context
        expect([403, 404]).toContain(res.status);
    });
});

// ────────────────────────────────────────────────────────────────────────────
//  DELETE /api/v1/system/notifications/:slug/archived
// ────────────────────────────────────────────────────────────────────────────
describe("DELETE /api/v1/system/notifications/:slug/archived", () => {

    it("should delete all archived notifications", async () => {
        await createNotification(orgId, userId, { isArchived: true, title: "Archived 1" });
        await createNotification(orgId, userId, { isArchived: true, title: "Archived 2" });
        await createNotification(orgId, userId, { isArchived: false, title: "Active" });

        const res = await request(app)
            .delete(`/api/v1/system/notifications/${orgSlug}/archived`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(200);
        expect(res.body.data.count).toBe(2);
    });

    it("should return 401 without auth token", async () => {
        const res = await request(app)
            .delete(`/api/v1/system/notifications/${orgSlug}/archived`);

        expect(res.status).toBe(401);
    });
});
