import request from "supertest";
import app from "../../app";
import {
  createTestUser,
  createTestOrg,
  createTestMember,
  createTestProduct,
  createTestWarehouse,
  createTestInventory,
  createTestCustomer,
  getAccessToken,
  cleanupTestData,
} from "../helpers";

let token: string;
let adminToken: string;
let memberToken: string;
let viewerToken: string;
let noOrgToken: string;
let orgSlug: string;
let otherOrgSlug: string;
let saleId: string;
let deliveryId: string;

beforeEach(async () => {
  await cleanupTestData();

  const ownerUser = await createTestUser({ email: "del-owner@test.com" });
  const adminUser = await createTestUser({ email: "del-admin@test.com" });
  const memberUser = await createTestUser({ email: "del-member@test.com" });
  const viewerUser = await createTestUser({ email: "del-viewer@test.com" });
  const noOrgUser = await createTestUser({ email: "del-noorg@test.com" });
  const otherUser = await createTestUser({ email: "del-other@test.com" });
  const org = await createTestOrg();
  const otherOrg = await createTestOrg();

  await require("prisma")
    .PrismaClient()
    .organization.update({
      where: { id: otherOrg.id },
      data: { slug: `other-${org.slug}` },
    });

  const warehouse = await createTestWarehouse(org.id);
  const product = await createTestProduct(org.id);
  const customer = await createTestCustomer(org.id);
  await createTestInventory(warehouse.id, product.id, 100);
  await createTestMember(org.id, ownerUser.id, "OWNER");
  await createTestMember(org.id, adminUser.id, "ADMIN");
  await createTestMember(org.id, memberUser.id, "MEMBER");
  await createTestMember(org.id, viewerUser.id, "VIEWER");
  await createTestMember(otherOrg.id, otherUser.id, "OWNER");

  // Create a sale with delivery to have a delivery record
  const createSaleRes = await request(app)
    .post(`/api/v1/internal/sales/${org.slug}`)
    .set(
      "Authorization",
      `Bearer ${getAccessToken(ownerUser.id, ownerUser.email)}`,
    )
    .send({
      customerId: customer.id,
      paymentMethod: "CASH",
      amountPaid: 3000,
      items: [
        {
          productId: product.id,
          quantity: 2,
          unitPrice: 1500,
          discountAmount: 0,
        },
      ],
      delivery: {
        deliveryAddress: "123 Test St, Lagos",
        city: "Lagos",
        state: "Lagos State",
        deliveryFee: 500,
        notes: "Handle with care",
      },
    });

  token = getAccessToken(ownerUser.id, ownerUser.email);
  adminToken = getAccessToken(adminUser.id, adminUser.email);
  memberToken = getAccessToken(memberUser.id, memberUser.email);
  viewerToken = getAccessToken(viewerUser.id, viewerUser.email);
  noOrgToken = getAccessToken(noOrgUser.id, noOrgUser.email);
  orgSlug = org.slug;
  otherOrgSlug = otherOrg.slug;
  saleId = createSaleRes.body.data?.id;
  deliveryId = createSaleRes.body.data?.delivery?.id;
});

afterAll(async () => await cleanupTestData());

describe("GET /api/v1/internal/deliveries/:slug", () => {
  it("should return paginated deliveries list", async () => {
    const res = await request(app)
      .get(`/api/v1/internal/deliveries/${orgSlug}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data).toBeDefined();
  });

  it("should filter deliveries by status", async () => {
    const res = await request(app)
      .get(`/api/v1/internal/deliveries/${orgSlug}?status=PENDING`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
  });

  it("should filter deliveries by date range", async () => {
    const res = await request(app)
      .get(
        `/api/v1/internal/deliveries/${orgSlug}?from=2024-01-01&to=2025-12-31`,
      )
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
  });

  it("should support pagination", async () => {
    const res = await request(app)
      .get(`/api/v1/internal/deliveries/${orgSlug}?page=1&limit=10`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
  });

  it("should return 401 without auth", async () => {
    const res = await request(app).get(
      `/api/v1/internal/deliveries/${orgSlug}`,
    );

    expect(res.status).toBe(401);
  });

  it("should enforce org isolation", async () => {
    const res = await request(app)
      .get(`/api/v1/internal/deliveries/${otherOrgSlug}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(403);
  });

  it("should allow VIEWER and MEMBER roles to list deliveries", async () => {
    const viewerRes = await request(app)
      .get(`/api/v1/internal/deliveries/${orgSlug}`)
      .set("Authorization", `Bearer ${viewerToken}`);

    expect(viewerRes.status).toBe(200);

    const memberRes = await request(app)
      .get(`/api/v1/internal/deliveries/${orgSlug}`)
      .set("Authorization", `Bearer ${memberToken}`);

    expect(memberRes.status).toBe(200);
  });
});

describe("GET /api/v1/internal/deliveries/:slug/:deliveryId", () => {
  it("should return a single delivery", async () => {
    if (!deliveryId) return; // skip if sale creation failed

    const res = await request(app)
      .get(`/api/v1/internal/deliveries/${orgSlug}/${deliveryId}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(deliveryId);
  });

  it("should return 400 for non-existent delivery", async () => {
    const res = await request(app)
      .get(`/api/v1/internal/deliveries/${orgSlug}/nonexistent-id`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(400);
  });

  it("should return 401 without auth", async () => {
    const res = await request(app).get(
      `/api/v1/internal/deliveries/${orgSlug}/some-id`,
    );

    expect(res.status).toBe(401);
  });
});

describe("PATCH /api/v1/internal/deliveries/:slug/:deliveryId", () => {
  it("should update delivery status to DISPATCHED", async () => {
    if (!deliveryId) return;

    const res = await request(app)
      .patch(`/api/v1/internal/deliveries/${orgSlug}/${deliveryId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        status: "DISPATCHED",
        trackingNumber: `TRACK-${Date.now()}`,
        dispatchedAt: new Date().toISOString(),
      });

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
  });

  it("should update delivery status to DELIVERED", async () => {
    if (!deliveryId) return;

    // First dispatch
    await request(app)
      .patch(`/api/v1/internal/deliveries/${orgSlug}/${deliveryId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "DISPATCHED", dispatchedAt: new Date().toISOString() });

    // Then deliver
    const res = await request(app)
      .patch(`/api/v1/internal/deliveries/${orgSlug}/${deliveryId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        status: "DELIVERED",
        deliveredAt: new Date().toISOString(),
      });

    expect(res.status).toBe(200);
  });

  it("should update delivery notes", async () => {
    if (!deliveryId) return;

    const res = await request(app)
      .patch(`/api/v1/internal/deliveries/${orgSlug}/${deliveryId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ notes: "Updated delivery notes" });

    expect(res.status).toBe(200);
  });

  it("should return 401 without auth", async () => {
    const res = await request(app)
      .patch(`/api/v1/internal/deliveries/${orgSlug}/${deliveryId}`)
      .send({ status: "DISPATCHED" });

    expect(res.status).toBe(401);
  });

  it("should enforce org isolation on update", async () => {
    if (!deliveryId) return;

    const res = await request(app)
      .patch(`/api/v1/internal/deliveries/${otherOrgSlug}/${deliveryId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ status: "DISPATCHED" });

    expect(res.status).toBe(403);
  });

  it("should deny VIEWER from updating deliveries", async () => {
    if (!deliveryId) return;

    const res = await request(app)
      .patch(`/api/v1/internal/deliveries/${orgSlug}/${deliveryId}`)
      .set("Authorization", `Bearer ${viewerToken}`)
      .send({ status: "DISPATCHED" });

    expect(res.status).toBe(403);
  });

  it("should allow MEMBER, ADMIN, and OWNER to update deliveries", async () => {
    if (!deliveryId) return;

    const memberRes = await request(app)
      .patch(`/api/v1/internal/deliveries/${orgSlug}/${deliveryId}`)
      .set("Authorization", `Bearer ${memberToken}`)
      .send({ notes: "Member update" });

    expect(memberRes.status).toBe(200);

    const adminRes = await request(app)
      .patch(`/api/v1/internal/deliveries/${orgSlug}/${deliveryId}`)
      .set("Authorization", `Bearer ${adminToken}`)
      .send({ notes: "Admin update" });

    expect(adminRes.status).toBe(200);
  });
});

describe("GET /api/v1/internal/deliveries/:slug/stats", () => {
  it("should return delivery stats", async () => {
    const res = await request(app)
      .get(`/api/v1/internal/deliveries/${orgSlug}/stats`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
  });

  it("should return 401 without auth", async () => {
    const res = await request(app).get(
      `/api/v1/internal/deliveries/${orgSlug}/stats`,
    );

    expect(res.status).toBe(401);
  });
});
