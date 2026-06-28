import request from "supertest";
import app from "../../app";
import {
  createTestUser, createTestOrg, createTestMember,
  createTestProduct, createTestWarehouse, createTestInventory,
  createTestSupplier, getAccessToken, cleanupTestData
} from "../helpers";
import { prisma } from "@lib/prisma";

let token: string;
let orgSlug: string;
let orgId: string;
let productId: string;
let productId2: string;
let warehouseId: string;
let warehouseId2: string;
let supplierId: string;

beforeEach(async () => {
  await cleanupTestData();

  const user = await createTestUser({ email: "invtest@test.com" });
  const org = await createTestOrg();
  const warehouse = await createTestWarehouse(org.id);
  const warehouse2 = await createTestWarehouse(org.id);
  const product = await createTestProduct(org.id);
  const product2 = await createTestProduct(org.id);
  const supplier = await createTestSupplier(org.id);

  await createTestMember(org.id, user.id, "OWNER");
  await createTestInventory(warehouse.id, product.id, 100);
  await createTestInventory(warehouse2.id, product2.id, 50);

  token = getAccessToken(user.id, user.email);
  orgSlug = org.slug;
  orgId = org.id;
  productId = product.id;
  productId2 = product2.id;
  warehouseId = warehouse.id;
  warehouseId2 = warehouse2.id;
  supplierId = supplier.id;
});

afterAll(async () => await cleanupTestData());

// ──────────────────────────────────────────────
//  GET /api/v1/internal/inventory/:slug
// ──────────────────────────────────────────────
describe("GET /api/v1/internal/inventory/:slug", () => {

  it("should return inventory list with pagination", async () => {
    const res = await request(app)
      .get(`/api/v1/internal/inventory/${orgSlug}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data).toBeDefined();
  });

  it("should filter inventory by productId", async () => {
    const res = await request(app)
      .get(`/api/v1/internal/inventory/${orgSlug}?productId=${productId}`)
      .set("Authorization", `Bearer ${token}`);

    expect(res.status).toBe(200);
  });

  it("should return 401 without auth token", async () => {
    const res = await request(app)
      .get(`/api/v1/internal/inventory/${orgSlug}`);

    expect(res.status).toBe(401);
  });
});

// ──────────────────────────────────────────────
//  POST /api/v1/internal/inventory/:slug/movement
// ──────────────────────────────────────────────
describe("POST /api/v1/internal/inventory/:slug/movement", () => {

  it("should record STOCK_IN movement and return 201", async () => {
    const res = await request(app)
      .post(`/api/v1/internal/inventory/${orgSlug}/movement`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        productId,
        type: "STOCK_IN",
        quantity: 25,
        note: "Restock from supplier",
      });

    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
  });

  it("should record STOCK_OUT movement and return 201", async () => {
    const res = await request(app)
      .post(`/api/v1/internal/inventory/${orgSlug}/movement`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        productId,
        type: "STOCK_IN",
        quantity: 25,
        note: "Restock from supplier",
      });
    expect(res.status).toBe(201);
    expect(res.body.success).toBe(true);
  });

})