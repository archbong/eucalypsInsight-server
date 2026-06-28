import { describe, it, expect, beforeAll, afterAll } from "@jest/globals";
import request from "supertest";
import { prisma } from "@lib/prisma";
import app from "../../app";
import {
  createTestUser,
  createTestOrg,
  createTestMember,
  createTestWarehouse,
  getAccessToken,
  cleanupTestData,
} from "../helpers";

const ensureTestApp = () => {
  let server: any;
  beforeAll(() => {
    server = app;
  });
  return () => server;
};

describe("Warehouse Routes — Integration Tests", () => {
  const testApp = ensureTestApp();
  const appInstance = testApp();

  let ownerToken: string;
  let adminToken: string;
  let memberToken: string;
  let viewerToken: string;
  let noOrgToken: string;
  let orgSlug: string;
  let orgId: string;
  let warehouseId: string;
  let otherOrgSlug: string;
  let otherOrgId: string;

  beforeAll(async () => {
    await cleanupTestData();

    const ownerUser = await createTestUser({ email: "wh-owner@test.com" });
    const adminUser = await createTestUser({ email: "wh-admin@test.com" });
    const memberUser = await createTestUser({ email: "wh-member@test.com" });
    const viewerUser = await createTestUser({ email: "wh-viewer@test.com" });
    const noOrgUser = await createTestUser({ email: "wh-noorg@test.com" });
    const org = await createTestOrg();

    // Update org plan/industry so feature gates pass (warehouses feature)
    await prisma.organization.update({
      where: { id: org.id },
      data: { plan: "growth", industry: "food" },
    });

    // Create a warehouse for the org (org has one automatically)
    const warehouse = await createTestWarehouse(org.id);
    warehouseId = warehouse.id;

    await createTestMember(org.id, ownerUser.id, "OWNER");
    await createTestMember(org.id, adminUser.id, "ADMIN");
    await createTestMember(org.id, memberUser.id, "MEMBER");
    await createTestMember(org.id, viewerUser.id, "VIEWER");

    // Other org for isolation tests
    const otherOrg = await prisma.organization.create({
      data: {
        name: "Other Warehouse Org",
        slug: `other-wh-org-${Date.now()}`,
        plan: "growth",
        industry: "food",
      },
    });

    ownerToken = getAccessToken(ownerUser.id, ownerUser.email);
    adminToken = getAccessToken(adminUser.id, adminUser.email);
    memberToken = getAccessToken(memberUser.id, memberUser.email);
    viewerToken = getAccessToken(viewerUser.id, viewerUser.email);
    noOrgToken = getAccessToken(noOrgUser.id, noOrgUser.email);

    orgSlug = org.slug;
    orgId = org.id;
    otherOrgSlug = otherOrg.slug;
    otherOrgId = otherOrg.id;
  });

  afterAll(async () => await cleanupTestData());

  // ── Get Warehouse ───────────────────────────────────────────────────

  describe("GET /api/v1/internal/warehouses/:slug", () => {
    it("should return the org's warehouse", async () => {
      const res = await request(app)
        .get(`/api/v1/internal/warehouses/${orgSlug}`)
        .set("Authorization", `Bearer ${ownerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.id).toBe(warehouseId);
      expect(res.body.data.name).toBe("Test Warehouse");
      expect(res.body.data.inventory).toBeDefined();
    });

    it("should return 401 without auth", async () => {
      const res = await request(app).get(
        `/api/v1/internal/warehouses/${orgSlug}`,
      );

      expect(res.status).toBe(401);
    });

    it("should return 403 for non-member (no org membership)", async () => {
      const res = await request(app)
        .get(`/api/v1/internal/warehouses/${orgSlug}`)
        .set("Authorization", `Bearer ${noOrgToken}`);

      expect(res.status).toBe(403);
    });

    it("should allow MEMBER and VIEWER to read warehouse", async () => {
      const memberRes = await request(app)
        .get(`/api/v1/internal/warehouses/${orgSlug}`)
        .set("Authorization", `Bearer ${memberToken}`);

      expect(memberRes.status).toBe(200);

      const viewerRes = await request(app)
        .get(`/api/v1/internal/warehouses/${orgSlug}`)
        .set("Authorization", `Bearer ${viewerToken}`);

      expect(viewerRes.status).toBe(200);
    });
  });

  // ── Update Warehouse ────────────────────────────────────────────────

  describe("PUT /api/v1/internal/warehouses/:slug/:warehouseId", () => {
    it("should update warehouse name and valuation method", async () => {
      const res = await request(app)
        .put(`/api/v1/internal/warehouses/${orgSlug}/${warehouseId}`)
        .set("Authorization", `Bearer ${ownerToken}`)
        .send({
          name: "Updated Warehouse",
          valuationMethod: "FIFO",
          city: "Abuja",
          state: "FCT",
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.name).toBe("Updated Warehouse");
      expect(res.body.data.valuationMethod).toBe("FIFO");
    });

    it("should allow ADMIN to update warehouse", async () => {
      const res = await request(app)
        .put(`/api/v1/internal/warehouses/${orgSlug}/${warehouseId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ name: "Admin Updated Warehouse" });

      expect(res.status).toBe(200);
      expect(res.body.data.name).toBe("Admin Updated Warehouse");
    });

    it("should return 403 for MEMBER updating warehouse", async () => {
      const res = await request(app)
        .put(`/api/v1/internal/warehouses/${orgSlug}/${warehouseId}`)
        .set("Authorization", `Bearer ${memberToken}`)
        .send({ name: "Member Update" });

      expect(res.status).toBe(403);
    });

    it("should return 403 for VIEWER updating warehouse", async () => {
      const res = await request(app)
        .put(`/api/v1/internal/warehouses/${orgSlug}/${warehouseId}`)
        .set("Authorization", `Bearer ${viewerToken}`)
        .send({ name: "Viewer Update" });

      expect(res.status).toBe(403);
    });

    it("should return 401 without auth", async () => {
      const res = await request(app)
        .put(`/api/v1/internal/warehouses/${orgSlug}/${warehouseId}`)
        .send({ name: "No Auth" });

      expect(res.status).toBe(401);
    });

    it("should return 400 for invalid valuation method", async () => {
      const res = await request(app)
        .put(`/api/v1/internal/warehouses/${orgSlug}/${warehouseId}`)
        .set("Authorization", `Bearer ${ownerToken}`)
        .send({ valuationMethod: "INVALID_METHOD" });

      expect(res.status).toBe(400);
    });

    it("should update to LIFO valuation method", async () => {
      const res = await request(app)
        .put(`/api/v1/internal/warehouses/${orgSlug}/${warehouseId}`)
        .set("Authorization", `Bearer ${ownerToken}`)
        .send({ valuationMethod: "LIFO" });

      expect(res.status).toBe(200);
      expect(res.body.data.valuationMethod).toBe("LIFO");
    });
  });

  // ── Create Warehouse (if not exists) ─────────────────────────────────

  describe("POST /api/v1/internal/warehouses/:slug", () => {
    it("should return error when org already has a warehouse", async () => {
      const res = await request(app)
        .post(`/api/v1/internal/warehouses/${orgSlug}`)
        .set("Authorization", `Bearer ${ownerToken}`)
        .send({
          name: "Duplicate Warehouse",
          city: "Port Harcourt",
          state: "Rivers",
          country: "Nigeria",
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/already has a warehouse/i);
    });
  });

  // ── Warehouse Stats ─────────────────────────────────────────────────

  describe("GET /api/v1/internal/warehouses/:slug/stats", () => {
    it("should return warehouse stats", async () => {
      const res = await request(app)
        .get(`/api/v1/internal/warehouses/${orgSlug}/stats`)
        .set("Authorization", `Bearer ${ownerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalProducts).toBeDefined();
      expect(res.body.data.totalInventoryValue).toBeDefined();
    });

    it("should return 401 without auth", async () => {
      const res = await request(app).get(
        `/api/v1/internal/warehouses/${orgSlug}/stats`,
      );

      expect(res.status).toBe(401);
    });
  });

  // ── Org Boundary Isolation ───────────────────────────────────────────

  describe("Org Boundary Isolation", () => {
    it("should not allow accessing another org's warehouse", async () => {
      const res = await request(app)
        .get(`/api/v1/internal/warehouses/${otherOrgSlug}`)
        .set("Authorization", `Bearer ${ownerToken}`);

      expect(res.status).toBe(403);
    });

    it("should not allow updating another org's warehouse", async () => {
      const res = await request(app)
        .put(`/api/v1/internal/warehouses/${otherOrgSlug}/${warehouseId}`)
        .set("Authorization", `Bearer ${ownerToken}`)
        .send({ name: "Cross Org Update" });

      expect(res.status).toBe(403);
    });
  });
});
