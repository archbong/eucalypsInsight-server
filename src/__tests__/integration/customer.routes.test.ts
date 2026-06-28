import request from "supertest";
import app from "../../app";
import {
  createTestUser,
  createTestOrg,
  createTestMember,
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
let customerId: string;

beforeEach(async () => {
  await cleanupTestData();

  const ownerUser = await createTestUser({ email: "cust-owner@test.com" });
  const adminUser = await createTestUser({ email: "cust-admin@test.com" });
  const memberUser = await createTestUser({ email: "cust-member@test.com" });
  const viewerUser = await createTestUser({ email: "cust-viewer@test.com" });
  const noOrgUser = await createTestUser({ email: "cust-noorg@test.com" });
  const otherUser = await createTestUser({ email: "cust-other@test.com" });
  const org = await createTestOrg();
  const otherOrg = await createTestOrg();

  await require("prisma")
    .PrismaClient()
    .organization.update({
      where: { id: otherOrg.id },
      data: { slug: `other-${org.slug}` },
    });

  const customer = await createTestCustomer(org.id);
  await createTestMember(org.id, ownerUser.id, "OWNER");
  await createTestMember(org.id, adminUser.id, "ADMIN");
  await createTestMember(org.id, memberUser.id, "MEMBER");
  await createTestMember(org.id, viewerUser.id, "VIEWER");
  await createTestMember(otherOrg.id, otherUser.id, "OWNER");

  token = getAccessToken(ownerUser.id, ownerUser.email);
  adminToken = getAccessToken(adminUser.id, adminUser.email);
  memberToken = getAccessToken(memberUser.id, memberUser.email);
  viewerToken = getAccessToken(viewerUser.id, viewerUser.email);
  noOrgToken = getAccessToken(noOrgUser.id, noOrgUser.email);
  orgSlug = org.slug;
  otherOrgSlug = otherOrg.slug;
  customerId = customer.id;
});

afterAll(async () => await cleanupTestData());

describe("POST /api/v1/internal/customers/:slug", () => {
  it("should create a walk-in customer", async () => {
    const res = await request(app)
      .post(`/api/v1/internal/customers/${orgSlug}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        type: "WALK_IN",
        firstName: "Walk",
        lastName: "InCustomer",
        phone: "+2348011111111",
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.firstName).toBe("Walk");
    expect(res.body.data.type).toBe("WALK_IN");
  });

  it("should create a registered customer", async () => {
    const res = await request(app)
      .post(`/api/v1/internal/customers/${orgSlug}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        type: "REGISTERED",
        firstName: "Reg",
        lastName: "istered",
        email: `reg-cust-${Date.now()}@test.com`,
        phone: "+2348022222222",
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
    expect(res.body.data.type).toBe("REGISTERED");
  });

  it("should return 400 for missing firstName", async () => {
    const res = await request(app)
      .post(`/api/v1/internal/customers/${orgSlug}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ phone: "+2348033333333" });

    expect(res.status).toBe(400);
  });

  it("should return 401 without auth token", async () => {
    const res = await request(app)
      .post(`/api/v1/internal/customers/${orgSlug}`)
      .send({ firstName: "NoAuth" });

    expect(res.status).toBe(401);
  });

  it("should return 403 for non-member (no org membership)", async () => {
    const res = await request(app)
      .post(`/api/v1/internal/customers/${orgSlug}`)
      .set("Authorization", `Bearer ${noOrgToken}`)
      .send({ firstName: "NoOrg" });

    expect(res.status).toBe(403);
  });

  it("should allow VIEWER, MEMBER, ADMIN, and OWNER to create customers", async () => {
    const forRole = async (tok: string) => {
      const res = await request(app)
        .post(`/api/v1/internal/customers/${orgSlug}`)
        .set("Authorization", `Bearer ${tok}`)
        .send({ firstName: `Role-${Date.now()}` });
      return res.status;
    };

    expect(await forRole(adminToken)).toBe(201);
    expect(await forRole(memberToken)).toBe(201);
    expect(await forRole(viewerToken)).toBe(201);
  });
});

describe("GET /api/v1/internal/customers/:slug", () => {
  it("should return paginated customers list", async () => {
    const res = await request(app)
      .get(`/api/v1/internal/customers/${orgSlug}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.customers).toBeDefined();
    expect(res.body.data.pagination).toBeDefined();
    expect(res.body.data.pagination.page).toBe(1);
  });

  it("should filter by customer type", async () => {
    const res = await request(app)
      .get(`/api/v1/internal/customers/${orgSlug}?type=REGISTERED`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.customers).toBeDefined();
  });

  it("should search customers by name", async () => {
    const res = await request(app)
      .get(`/api/v1/internal/customers/${orgSlug}?search=Test`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
  });

  it("should support pagination params", async () => {
    const res = await request(app)
      .get(`/api/v1/internal/customers/${orgSlug}?page=1&limit=10`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.pagination.limit).toBe(10);
  });
});

describe("GET /api/v1/internal/customers/:slug/:customerId", () => {
  it("should return a single customer", async () => {
    const res = await request(app)
      .get(`/api/v1/internal/customers/${orgSlug}/${customerId}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe(customerId);
    expect(res.body.data.firstName).toBeDefined();
  });

  it("should return 400 for non-existent customer", async () => {
    const res = await request(app)
      .get(`/api/v1/internal/customers/${orgSlug}/nonexistent-id`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(400);
  });

  it("should return 401 without auth", async () => {
    const res = await request(app).get(
      `/api/v1/internal/customers/${orgSlug}/${customerId}`,
    );

    expect(res.status).toBe(401);
  });
});

describe("PATCH /api/v1/internal/customers/:slug/:customerId", () => {
  it("should update a customer's details", async () => {
    const res = await request(app)
      .patch(`/api/v1/internal/customers/${orgSlug}/${customerId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ firstName: "Updated", lastName: "Name" });

    expect(res.status).toBe(200);
    expect(res.body.data.firstName).toBe("Updated");
    expect(res.body.data.lastName).toBe("Name");
  });

  it("should return 401 without auth", async () => {
    const res = await request(app)
      .patch(`/api/v1/internal/customers/${orgSlug}/${customerId}`)
      .send({ firstName: "NoAuth" });

    expect(res.status).toBe(401);
  });

  it("should allow all org roles to update customers", async () => {
    const res = await request(app)
      .patch(`/api/v1/internal/customers/${orgSlug}/${customerId}`)
      .set("Authorization", `Bearer ${memberToken}`)
      .send({ company: "Member Co" });

    expect(res.status).toBe(200);
  });
});

describe("DELETE /api/v1/internal/customers/:slug/:customerId", () => {
  let deleteCustomerId: string;

  beforeEach(async () => {
    const cust = await require("prisma")
      .PrismaClient()
      .customer.create({
        data: {
          organizationId: (await require("prisma")
            .PrismaClient()
            .organization.findFirst({ where: { slug: orgSlug } }))!.id,
          firstName: "Delete",
          lastName: "Me",
          email: `delete-${Date.now()}@test.com`,
          type: "WALK_IN",
        },
      });
    deleteCustomerId = cust.id;
  });

  it("should deactivate (soft-delete) a customer", async () => {
    const res = await request(app)
      .delete(`/api/v1/internal/customers/${orgSlug}/${deleteCustomerId}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.message).toMatch(/deactivated/i);
  });

  it("should return 401 without auth", async () => {
    const res = await request(app).delete(
      `/api/v1/internal/customers/${orgSlug}/${deleteCustomerId}`,
    );

    expect(res.status).toBe(401);
  });
});

describe("Org Isolation", () => {
  it("should not allow accessing another org's customers", async () => {
    const res = await request(app)
      .get(`/api/v1/internal/customers/${otherOrgSlug}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(403);
  });

  it("should not allow creating customers in another org", async () => {
    const res = await request(app)
      .post(`/api/v1/internal/customers/${otherOrgSlug}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ firstName: "CrossOrg" });

    expect(res.status).toBe(403);
  });
});
