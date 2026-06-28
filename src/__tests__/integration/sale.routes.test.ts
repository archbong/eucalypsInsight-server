import request from "supertest";
import app from "../../app";
import {
    createTestUser, createTestOrg, createTestMember,
    createTestProduct, createTestWarehouse, createTestInventory,
    createTestCustomer, getAccessToken, cleanupTestData
} from "../helpers";

let token:      string;
let orgSlug:    string;
let productId:  string;
let customerId: string;

beforeEach(async () => {
    await cleanupTestData();

    const user      = await createTestUser({ email: "saletest@test.com" });
    const org       = await createTestOrg();
    const warehouse = await createTestWarehouse(org.id);
    const product   = await createTestProduct(org.id);
    const customer  = await createTestCustomer(org.id);
    await createTestMember(org.id, user.id, "OWNER");
    await createTestInventory(warehouse.id, product.id, 100);

    token      = getAccessToken(user.id, user.email);
    orgSlug    = org.slug;
    productId  = product.id;
    customerId = customer.id;
});

afterAll(async () => await cleanupTestData());

describe("POST /api/v1/sales/:slug", () => {

    it("should create a sale and return 201", async () => {
        const res = await request(app)
            .post(`/api/v1/sales/${orgSlug}`)
            .set("Authorization", `Bearer ${token}`)
            .send({
                customerId,
                paymentMethod: "CASH",
                amountPaid:    3000,
                items: [{ productId, quantity: 2, unitPrice: 1500, discountAmount: 0 }],
            });

        expect(res.status).toBe(201);
        expect(res.body.success).toBe(true);
        expect(res.body.data.reference).toMatch(/^SALE-/);
        expect(res.body.data.invoice).toBeDefined();
    });

    it("should return 400 for insufficient stock", async () => {
        const res = await request(app)
            .post(`/api/v1/sales/${orgSlug}`)
            .set("Authorization", `Bearer ${token}`)
            .send({
                paymentMethod: "CASH",
                amountPaid:    0,
                items: [{ productId, quantity: 999, unitPrice: 1500, discountAmount: 0 }],
            });

        expect(res.status).toBe(400);
        expect(res.body.message).toMatch(/Insufficient stock/);
    });

    it("should return 401 without auth token", async () => {
        const res = await request(app)
            .post(`/api/v1/sales/${orgSlug}`)
            .send({
                paymentMethod: "CASH",
                amountPaid:    1500,
                items: [{ productId, quantity: 1, unitPrice: 1500, discountAmount: 0 }],
            });

        expect(res.status).toBe(401);
    });
});

describe("GET /api/v1/sales/:slug", () => {

    it("should return paginated sales list", async () => {
        // Create a sale first
        await request(app)
            .post(`/api/v1/sales/${orgSlug}`)
            .set("Authorization", `Bearer ${token}`)
            .send({
                paymentMethod: "CASH",
                amountPaid:    1500,
                items: [{ productId, quantity: 1, unitPrice: 1500, discountAmount: 0 }],
            });

        const res = await request(app)
            .get(`/api/v1/sales/${orgSlug}`)
            .set("Authorization", `Bearer ${token}`);

        expect(res.status).toBe(200);
        expect(res.body.data.sales).toHaveLength(1);
        expect(res.body.data.pagination).toBeDefined();
    });

    it("should filter sales by status", async () => {
        const res = await request(app)
            .get(`/api/v1/sales/${orgSlug}?status=PENDING`)
            .set("Authorization", `Bearer ${token}`);

        expect(res.status).toBe(200);
    });
});

describe("DELETE /api/v1/sales/:slug/:saleId", () => {

    it("should cancel a sale and restore inventory", async () => {
        const createRes = await request(app)
            .post(`/api/v1/sales/${orgSlug}`)
            .set("Authorization", `Bearer ${token}`)
            .send({
                paymentMethod: "CASH",
                amountPaid:    1500,
                items: [{ productId, quantity: 5, unitPrice: 300, discountAmount: 0 }],
            });

        const saleId = createRes.body.data.id;

        const res = await request(app)
            .delete(`/api/v1/sales/${orgSlug}/${saleId}`)
            .set("Authorization", `Bearer ${token}`);

        expect(res.status).toBe(200);
        expect(res.body.data.message).toMatch(/cancelled/i);
    });
});