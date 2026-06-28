import request from "supertest";
import app from "../../app";
import {
    createTestUser, createTestOrg, createTestMember,
    createTestProduct, createTestWarehouse, createTestInventory,
    createTestSupplier, createTestCustomer, getAccessToken, cleanupTestData
} from "../helpers";
import { prisma } from "@lib/prisma";

let token: string;
let orgSlug: string;
let orgId: string;
let warehouseId: string;
let productId: string;
let productId2: string;
let supplierId: string;
let customerId: string;

beforeEach(async () => {
    await cleanupTestData();

    const user = await createTestUser({ email: "concur@test.com" });
    const org = await createTestOrg();
    const warehouse = await createTestWarehouse(org.id);
    const warehouse2 = await createTestWarehouse(org.id);
    const product = await createTestProduct(org.id);
    const product2 = await createTestProduct(org.id);
    const supplier = await createTestSupplier(org.id);
    const customer = await createTestCustomer(org.id);

    await createTestMember(org.id, user.id, "OWNER");
    await createTestInventory(warehouse.id, product.id, 50);   // only 50 units
    await createTestInventory(warehouse2.id, product2.id, 100);

    token = getAccessToken(user.id, user.email);
    orgSlug = org.slug;
    orgId = org.id;
    warehouseId = warehouse.id;
    productId = product.id;
    productId2 = product2.id;
    supplierId = supplier.id;
    customerId = customer.id;
});

afterAll(async () => await cleanupTestData());

describe("Race Conditions", () => {

    it("should prevent overselling from concurrent requests", async () => {
        // Fire 3 concurrent requests, each trying to buy 30 units (total 90, only 50 available)
        const requests = Array.from({ length: 3 }, () =>
            request(app)
                .post(`/api/v1/internal/sales/${orgSlug}`)
                .set("Authorization", `Bearer ${token}`)
                .send({
                    customerId,
                    paymentMethod: "CASH",
                    amountPaid: 45000,
                    items: [{ productId, quantity: 30, unitPrice: 1500, discountAmount: 0 }],
                })
        );

        const responses = await Promise.all(requests);

        // Count successes
        const successes = responses.filter(r => r.status === 201);

        // At most 1 should succeed (50 / 30 = 1 full batch, remainder 20 insufficient for second)
        expect(successes.length).toBeLessThanOrEqual(1);

        // Verify database consistency - total sold should not exceed 50
        const finalInventory = await prisma.inventory.findUnique({
            where: {
                warehouseId_productId_variantId: {
                    warehouseId,
                    productId,
                    variantId: null as any,
                },
            },
        });

        // The 50 units minus whatever was sold
        const totalSold = successes.reduce((sum, r) => {
            return sum + (r.body.data?.items?.[0]?.quantity ?? 0);
        }, 0);
        expect(totalSold).toBeLessThanOrEqual(50);
        expect(finalInventory!.quantity).toBe(50 - totalSold);
    });

    it("should handle concurrent purchase order receiving", async () => {
        // First create a purchase order with enough stock
        const poRes = await request(app)
            .post(`/api/v1/internal/inventory/${orgSlug}/purchase-orders`)
            .set("Authorization", `Bearer ${token}`)
            .send({
                supplierId,
                notes: "Concurrent test PO",
                items: [{ productId, quantity: 100, costPrice: 500 }],
            });

        expect(poRes.status).toBe(201);
        const poId = poRes.body.data?.id;
        const poItemId = poRes.body.data?.items?.[0]?.id;
        expect(poId).toBeDefined();
        expect(poItemId).toBeDefined();

        // Fire 2 concurrent receive operations
        const requests = Array.from({ length: 2 }, () =>
            request(app)
                .post(`/api/v1/internal/inventory/${orgSlug}/purchase-orders/${poId}/receive`)
                .set("Authorization", `Bearer ${token}`)
                .send({
                    items: [{ purchaseOrderItemId: poItemId, receivedQty: 60 }],
                })
        );

        const responses = await Promise.all(requests);

        // At least one should succeed
        const hasSuccess = responses.some(r => r.status === 200);
        expect(hasSuccess).toBe(true);

        // Verify total received does not exceed ordered quantity
        const finalPO = await prisma.purchaseOrder.findUnique({
            where: { id: poId },
            include: { items: true },
        });

        const totalReceived = finalPO!.items[0].receivedQty;
        expect(totalReceived).toBeLessThanOrEqual(100);
    });

    it("should handle concurrent stock transfer completion", async () => {
        // Create a stock transfer
        const transferRes = await request(app)
            .post(`/api/v1/internal/inventory/${orgSlug}/transfers`)
            .set("Authorization", `Bearer ${token}`)
            .send({
                toWarehouseId: warehouseId, // transfer to another warehouse
                note: "Concurrent test",
                items: [{ productId, quantity: 30 }],
            });

        expect(transferRes.status).toBe(201);
        const transferId = transferRes.body.data?.id;
        expect(transferId).toBeDefined();

        // Fire 2 concurrent completions
        const requests = Array.from({ length: 2 }, () =>
            request(app)
                .post(`/api/v1/internal/inventory/${orgSlug}/transfers/${transferId}/complete`)
                .set("Authorization", `Bearer ${token}`)
        );

        const responses = await Promise.all(requests);
        const successes = responses.filter(r => r.status === 200);

        // Only one should succeed (idempotency / state check)
        expect(successes.length).toBeLessThanOrEqual(1);
    });
});
