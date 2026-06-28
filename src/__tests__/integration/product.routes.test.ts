import request from "supertest";
import app from "../../app";
import {
  createTestUser,
  createTestOrg,
  createTestMember,
  createTestProduct,
  createTestWarehouse,
  createTestCategory,
  createTestSupplier,
  getAccessToken,
  cleanupTestData,
} from "../helpers";

let token: string;
let orgSlug: string;
let otherOrgSlug: string;
let productId: string;
let categoryId: string;
let supplierId: string;

beforeEach(async () => {
  await cleanupTestData();

  const user = await createTestUser({ email: "product-test@test.com" });
  const otherUser = await createTestUser({ email: "other-org@test.com" });
  const org = await createTestOrg();
  const otherOrg = await createTestOrg();
  // Make the second org slug different
  await require("prisma")
    .PrismaClient()
    .organization.update({
      where: { id: otherOrg.id },
      data: { slug: `other-${org.slug}` },
    });

  const warehouse = await createTestWarehouse(org.id);
  const category = await createTestCategory(org.id);
  const supplier = await createTestSupplier(org.id);
  const product = await createTestProduct(org.id, category.id, supplier.id);
  await createTestMember(org.id, user.id, "OWNER");
  await createTestMember(otherOrg.id, otherUser.id, "OWNER");

  token = getAccessToken(user.id, user.email);
  orgSlug = org.slug;
  otherOrgSlug = otherOrg.slug;
  productId = product.id;
  categoryId = category.id;
  supplierId = supplier.id;
});

afterAll(async () => await cleanupTestData());

describe("Product CRUD", () => {
  it("should create a product", async () => {
    const res = await request(app)
      .post(`/api/v1/internal/products/${orgSlug}`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: "New Product",
        sku: `SKU-NEW-${Date.now()}`,
        costPrice: 500,
        sellingPrice: 750,
        unit: "piece",
        categoryId,
        supplierId,
        taxRate: 7.5,
      });
    expect(res.status).toBe(201);
    expect(res.body.data.name).toBe("New Product");
    expect(res.body.data.taxRate).toBe(7.5);
  });

  it("should update a product", async () => {
    const res = await request(app)
      .patch(`/api/v1/internal/products/${orgSlug}/${productId}`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: "Updated Product", sellingPrice: 2000 });
    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe("Updated Product");
  });

  it("should get products list", async () => {
    const res = await request(app)
      .get(`/api/v1/internal/products/${orgSlug}`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(res.body.data.products).toBeDefined();
    expect(res.body.data.pagination).toBeDefined();
  });

  it("should reject unauthenticated requests", async () => {
    const res = await request(app)
      .post(`/api/v1/internal/products/${orgSlug}`)
      .send({ name: "No Auth Product" });
    expect(res.status).toBe(401);
  });

  it("should enforce org isolation", async () => {
    const res = await request(app)
      .get(`/api/v1/internal/products/${otherOrgSlug}`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(403);
  });
});

describe("Category CRUD", () => {
  it("should create a category", async () => {
    const res = await request(app)
      .post(`/api/v1/internal/products/${orgSlug}/categories`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name: `New Category ${Date.now()}` });
    expect(res.status).toBe(201);
    expect(res.body.data.name).toMatch(/New Category/);
  });

  it("should list categories", async () => {
    const res = await request(app)
      .get(`/api/v1/internal/products/${orgSlug}/categories`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body)).toBe(true);
    expect(res.body.length).toBeGreaterThanOrEqual(1);
  });

  it("should not allow duplicate category names in same org", async () => {
    const name = `Unique-${Date.now()}`;
    await request(app)
      .post(`/api/v1/internal/products/${orgSlug}/categories`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name });
    const res = await request(app)
      .post(`/api/v1/internal/products/${orgSlug}/categories`)
      .set("Authorization", `Bearer ${token}`)
      .send({ name });
    expect(res.status).toBe(409);
  });
});

describe("Supplier CRUD", () => {
  it("should create a supplier", async () => {
    const res = await request(app)
      .post(`/api/v1/internal/products/${orgSlug}/suppliers`)
      .set("Authorization", `Bearer ${token}`)
      .send({
        name: `Supplier ${Date.now()}`,
        email: `supplier-${Date.now()}@test.com`,
        phone: "+2348000000000",
      });
    expect(res.status).toBe(201);
  });

  it("should list suppliers", async () => {
    const res = await request(app)
      .get(`/api/v1/internal/products/${orgSlug}/suppliers`)
      .set("Authorization", `Bearer ${token}`);
    expect(res.status).toBe(200);
  });
});
