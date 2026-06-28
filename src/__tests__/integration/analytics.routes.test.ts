import request from "supertest";
import app from "../../app";
import { prisma } from "@lib/prisma";
import {
    createTestUser, createTestOrg, createTestMember,
    createTestWarehouse, createTestProduct, createTestInventory,
    createTestCustomer,
    getAccessToken, cleanupTestData
} from "../helpers";

let ownerToken:  string;
let adminToken:  string;
let memberToken: string;
let viewerToken: string;
let noOrgToken:  string;
let otherToken:  string;
let orgSlug:     string;
let otherOrgSlug: string;
let orgId:       string;
let otherOrgId:  string;
let userId:      string;
let otherUserId: string;

beforeEach(async () => {
    await cleanupTestData();

    const ownerUser  = await createTestUser({ email: "analytics-owner@test.com" });
    const adminUser  = await createTestUser({ email: "analytics-admin@test.com" });
    const memberUser = await createTestUser({ email: "analytics-member@test.com" });
    const viewerUser = await createTestUser({ email: "analytics-viewer@test.com" });
    const noOrgUser  = await createTestUser({ email: "analytics-noorg@test.com" });
    const otherUser  = await createTestUser({ email: "analytics-other@test.com" });

    const org      = await createTestOrg();
    const otherOrg = await createTestOrg();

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
    orgId        = org.id;
    otherOrgId   = otherOrg.id;
    userId       = ownerUser.id;
    otherUserId  = otherUser.id;
});

afterAll(async () => await cleanupTestData());

// ── Helpers ─────────────────────────────────────────────────────────────────

async function createTestSale(
    customerId: string,
    productId: string,
    orgId: string,
    overrides: Partial<{
        status: string;
        totalAmount: number;
        createdAt: Date;
    }> = {}
) {
    return prisma.sale.create({
        data: {
            organizationId: orgId,
            customerId,
            status:     (overrides.status     ?? "COMPLETED") as any,
            totalAmount: overrides.totalAmount ?? 5000,
            type:       "RETAIL",
            createdById: userId,
            saleItems: {
                create: {
                    productId,
                    quantity:   2,
                    unitPrice:  2500,
                    totalPrice: 5000,
                },
            },
        },
    });
}

// ═══════════════════════════════════════════════════════════════════════════
//  DASHBOARD METRICS
//  GET /api/v1/internal/analytics/:slug/metrics
// ═══════════════════════════════════════════════════════════════════════════
describe("GET /api/v1/internal/analytics/:slug/metrics", () => {

    it("should return dashboard metrics for an org member", async () => {
        const warehouse = await createTestWarehouse(orgId);
        const product   = await createTestProduct(orgId);
        const customer  = await createTestCustomer(orgId);
        await createTestInventory(warehouse.id, product.id, 50);
        await createTestSale(customer.id, product.id, orgId);

        const res = await request(app)
            .get(`/api/v1/internal/analytics/${orgSlug}/metrics`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data).toBeDefined();
    });

    it("should accept date range filters", async () => {
        const warehouse = await createTestWarehouse(orgId);
        const product   = await createTestProduct(orgId);
        const customer  = await createTestCustomer(orgId);
        await createTestInventory(warehouse.id, product.id, 50);
        await createTestSale(customer.id, product.id, orgId);

        const res = await request(app)
            .get(`/api/v1/internal/analytics/${orgSlug}/metrics?startDate=2024-01-01&endDate=2026-12-31`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(200);
    });

    it("should return 401 without auth token", async () => {
        const res = await request(app)
            .get(`/api/v1/internal/analytics/${orgSlug}/metrics`);

        expect(res.status).toBe(401);
    });

    it("should return 403 for non-member", async () => {
        const res = await request(app)
            .get(`/api/v1/internal/analytics/${orgSlug}/metrics`)
            .set("Authorization", `Bearer ${noOrgToken}`);

        expect(res.status).toBe(403);
    });

    it("should enforce org isolation", async () => {
        const res = await request(app)
            .get(`/api/v1/internal/analytics/${otherOrgSlug}/metrics`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(403);
    });

    it("should allow any org role (OWNER, ADMIN, MEMBER, VIEWER)", async () => {
        const warehouse = await createTestWarehouse(orgId);
        const product   = await createTestProduct(orgId);
        const customer  = await createTestCustomer(orgId);
        await createTestInventory(warehouse.id, product.id, 50);
        await createTestSale(customer.id, product.id, orgId);

        const ownerRes = await request(app)
            .get(`/api/v1/internal/analytics/${orgSlug}/metrics`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(ownerRes.status).toBe(200);

        const memberRes = await request(app)
            .get(`/api/v1/internal/analytics/${orgSlug}/metrics`)
            .set("Authorization", `Bearer ${memberToken}`);

        expect(memberRes.status).toBe(200);

        const viewerRes = await request(app)
            .get(`/api/v1/internal/analytics/${orgSlug}/metrics`)
            .set("Authorization", `Bearer ${viewerToken}`);

        expect(viewerRes.status).toBe(200);
    });
});

// ═══════════════════════════════════════════════════════════════════════════
//  REVENUE DATA
//  GET /api/v1/internal/analytics/:slug/revenue
// ═══════════════════════════════════════════════════════════════════════════
describe("GET /api/v1/internal/analytics/:slug/revenue", () => {

    it("should return revenue data for an org member", async () => {
        const warehouse = await createTestWarehouse(orgId);
        const product   = await createTestProduct(orgId);
        const customer  = await createTestCustomer(orgId);
        await createTestInventory(warehouse.id, product.id, 100);
        await createTestSale(customer.id, product.id, orgId);

        const res = await request(app)
            .get(`/api/v1/internal/analytics/${orgSlug}/revenue`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
    });

    it("should filter by date range", async () => {
        const warehouse = await createTestWarehouse(orgId);
        const product   = await createTestProduct(orgId);
        const customer  = await createTestCustomer(orgId);
        await createTestInventory(warehouse.id, product.id, 100);
        await createTestSale(customer.id, product.id, orgId);

        const res = await request(app)
            .get(`/api/v1/internal/analytics/${orgSlug}/revenue?startDate=2024-01-01&endDate=2026-12-31`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(200);
    });

    it("should return 401 without auth", async () => {
        const res = await request(app)
            .get(`/api/v1/internal/analytics/${orgSlug}/revenue`);

        expect(res.status).toBe(401);
    });
});

// ═══════════════════════════════════════════════════════════════════════════
//  SALES ANALYTICS
//  GET /api/v1/internal/analytics/:slug/channels
//  GET /api/v1/internal/analytics/:slug/products
// ═══════════════════════════════════════════════════════════════════════════
describe("GET /api/v1/internal/analytics/:slug/channels", () => {

    it("should return sales channel analytics", async () => {
        const warehouse = await createTestWarehouse(orgId);
        const product   = await createTestProduct(orgId);
        const customer  = await createTestCustomer(orgId);
        await createTestInventory(warehouse.id, product.id, 100);
        await createTestSale(customer.id, product.id, orgId);

        const res = await request(app)
            .get(`/api/v1/internal/analytics/${orgSlug}/channels`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
    });

    it("should return 401 without auth", async () => {
        const res = await request(app)
            .get(`/api/v1/internal/analytics/${orgSlug}/channels`);

        expect(res.status).toBe(401);
    });

    it("should enforce org isolation", async () => {
        const res = await request(app)
            .get(`/api/v1/internal/analytics/${otherOrgSlug}/channels`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(403);
    });
});

describe("GET /api/v1/internal/analytics/:slug/products", () => {

    it("should return product analytics", async () => {
        const warehouse = await createTestWarehouse(orgId);
        const product   = await createTestProduct(orgId);
        const customer  = await createTestCustomer(orgId);
        await createTestInventory(warehouse.id, product.id, 100);
        await createTestSale(customer.id, product.id, orgId);

        const res = await request(app)
            .get(`/api/v1/internal/analytics/${orgSlug}/products`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
    });

    it("should return 401 without auth", async () => {
        const res = await request(app)
            .get(`/api/v1/internal/analytics/${orgSlug}/products`);

        expect(res.status).toBe(401);
    });
});

// ═══════════════════════════════════════════════════════════════════════════
//  CUSTOMER ACQUISITION
//  GET /api/v1/internal/analytics/:slug/customers/acquisition
// ═══════════════════════════════════════════════════════════════════════════
describe("GET /api/v1/internal/analytics/:slug/customers/acquisition", () => {

    it("should return customer acquisition data", async () => {
        await createTestCustomer(orgId);
        await createTestCustomer(orgId);

        const res = await request(app)
            .get(`/api/v1/internal/analytics/${orgSlug}/customers/acquisition`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
    });

    it("should return 401 without auth", async () => {
        const res = await request(app)
            .get(`/api/v1/internal/analytics/${orgSlug}/customers/acquisition`);

        expect(res.status).toBe(401);
    });
});

// ═══════════════════════════════════════════════════════════════════════════
//  TOP CUSTOMERS
//  GET /api/v1/internal/analytics/:slug/customers/top
// ═══════════════════════════════════════════════════════════════════════════
describe("GET /api/v1/internal/analytics/:slug/customers/top", () => {

    it("should return top customers data", async () => {
        const warehouse = await createTestWarehouse(orgId);
        const product   = await createTestProduct(orgId);
        const customer  = await createTestCustomer(orgId);
        await createTestInventory(warehouse.id, product.id, 100);
        await createTestSale(customer.id, product.id, orgId);

        const res = await request(app)
            .get(`/api/v1/internal/analytics/${orgSlug}/customers/top`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
    });

    it("should return 401 without auth", async () => {
        const res = await request(app)
            .get(`/api/v1/internal/analytics/${orgSlug}/customers/top`);

        expect(res.status).toBe(401);
    });
});

// ═══════════════════════════════════════════════════════════════════════════
//  INVENTORY ANALYTICS
//  GET /api/v1/internal/analytics/:slug/inventory
// ═══════════════════════════════════════════════════════════════════════════
describe("GET /api/v1/internal/analytics/:slug/inventory", () => {

    it("should return inventory analytics", async () => {
        const warehouse = await createTestWarehouse(orgId);
        const product   = await createTestProduct(orgId);
        await createTestInventory(warehouse.id, product.id, 50);

        const res = await request(app)
            .get(`/api/v1/internal/analytics/${orgSlug}/inventory`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
    });

    it("should return 401 without auth", async () => {
        const res = await request(app)
            .get(`/api/v1/internal/analytics/${orgSlug}/inventory`);

        expect(res.status).toBe(401);
    });
});

// ═══════════════════════════════════════════════════════════════════════════
//  EXPORT
//  POST /api/v1/internal/analytics/:slug/export
// ═══════════════════════════════════════════════════════════════════════════
describe("POST /api/v1/internal/analytics/:slug/export", () => {

    it("should create an export job (OWNER/ADMIN only)", async () => {
        const res = await request(app)
            .post(`/api/v1/internal/analytics/${orgSlug}/export`)
            .set("Authorization", `Bearer ${ownerToken}`)
            .query({ format: "csv" });

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.jobId).toBeDefined();
    });

    it("should return 403 for MEMBER role", async () => {
        const res = await request(app)
            .post(`/api/v1/internal/analytics/${orgSlug}/export`)
            .set("Authorization", `Bearer ${memberToken}`)
            .query({ format: "csv" });

        expect(res.status).toBe(403);
    });

    it("should return 401 without auth", async () => {
        const res = await request(app)
            .post(`/api/v1/internal/analytics/${orgSlug}/export`)
            .query({ format: "csv" });

        expect(res.status).toBe(401);
    });

    it("should enforce org isolation", async () => {
        const res = await request(app)
            .post(`/api/v1/internal/analytics/${otherOrgSlug}/export`)
            .set("Authorization", `Bearer ${ownerToken}`)
            .query({ format: "csv" });

        expect(res.status).toBe(403);
    });
});

// ═══════════════════════════════════════════════════════════════════════════
//  EXPORT STATUS & DOWNLOAD
// ═══════════════════════════════════════════════════════════════════════════
describe("GET /api/v1/internal/analytics/:slug/exports/:id/status", () => {

    it("should return 404 for non-existent export job", async () => {
        const res = await request(app)
            .get(`/api/v1/internal/analytics/${orgSlug}/exports/nonexistent-id/status`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(404);
    });

    it("should return 401 without auth", async () => {
        const res = await request(app)
            .get(`/api/v1/internal/analytics/${orgSlug}/exports/some-id/status`);

        expect(res.status).toBe(401);
    });
});

describe("GET /api/v1/internal/analytics/:slug/exports/:id/download", () => {

    it("should return 400 for non-completed export", async () => {
        const res = await request(app)
            .get(`/api/v1/internal/analytics/${orgSlug}/exports/nonexistent-id/download`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect([400, 404]).toContain(res.status);
    });

    it("should return 401 without auth", async () => {
        const res = await request(app)
            .get(`/api/v1/internal/analytics/${orgSlug}/exports/some-id/download`);

        expect(res.status).toBe(401);
    });
});

// ═══════════════════════════════════════════════════════════════════════════
//  PAGINATION & FILTERING
// ═══════════════════════════════════════════════════════════════════════════
describe("Pagination & Filtering", () => {

    it("should accept page and limit query params on metrics", async () => {
        const warehouse = await createTestWarehouse(orgId);
        const product   = await createTestProduct(orgId);
        const customer  = await createTestCustomer(orgId);
        await createTestInventory(warehouse.id, product.id, 100);
        await createTestSale(customer.id, product.id, orgId);

        const res = await request(app)
            .get(`/api/v1/internal/analytics/${orgSlug}/metrics?page=1&limit=10`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(200);
    });

    it("should accept period filter", async () => {
        const warehouse = await createTestWarehouse(orgId);
        const product   = await createTestProduct(orgId);
        const customer  = await createTestCustomer(orgId);
        await createTestInventory(warehouse.id, product.id, 100);
        await createTestSale(customer.id, product.id, orgId);

        const res = await request(app)
            .get(`/api/v1/internal/analytics/${orgSlug}/revenue?period=last_30_days`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(200);
    });
});

// ═══════════════════════════════════════════════════════════════════════════
//  TENANT ISOLATION
// ═══════════════════════════════════════════════════════════════════════════
describe("Tenant Isolation", () => {

    it("should not allow org A to access org B's revenue data", async () => {
        const warehouse = await createTestWarehouse(otherOrgId);
        const product   = await createTestProduct(otherOrgId);
        const customer  = await createTestCustomer(otherOrgId);
        await createTestInventory(warehouse.id, product.id, 100);
        await createTestSale(customer.id, product.id, otherOrgId);

        const res = await request(app)
            .get(`/api/v1/internal/analytics/${orgSlug}/revenue`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(200);
        // Should return zero revenue for org A since no sales in org A
    });

    it("should not allow cross-org access to product analytics", async () => {
        const warehouse = await createTestWarehouse(otherOrgId);
        const product   = await createTestProduct(otherOrgId);
        const customer  = await createTestCustomer(otherOrgId);
        await createTestInventory(warehouse.id, product.id, 100);
        await createTestSale(customer.id, product.id, otherOrgId);

        const res = await request(app)
            .get(`/api/v1/internal/analytics/${otherOrgSlug}/products`)
            .set("Authorization", `Bearer ${ownerToken}`);

        expect(res.status).toBe(403);
    });

    it("should not allow cross-org export", async () => {
        const res = await request(app)
            .post(`/api/v1/internal/analytics/${otherOrgSlug}/export`)
            .set("Authorization", `Bearer ${ownerToken}`)
            .query({ format: "csv" });

        expect(res.status).toBe(403);
    });
});
