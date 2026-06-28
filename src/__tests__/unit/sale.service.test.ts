import { expect } from "@jest/globals";
import { saleService } from "@v1/internal/sale/sale.service";
import { prisma } from "@lib/prisma";
import {
    createTestUser, createTestOrg, createTestProduct,
    createTestWarehouse, createTestInventory,
    createTestCustomer, cleanupTestData
} from "../helpers";


beforeEach(async () => await cleanupTestData());
afterAll(async  () => await cleanupTestData());

describe("Sale Service — createSale()", () => {

    it("should create a sale and deduct inventory", async () => {
        const user      = await createTestUser();
        const org       = await createTestOrg();
        const warehouse = await createTestWarehouse(org.id);
        const product   = await createTestProduct(org.id);
        const customer  = await createTestCustomer(org.id);
        await createTestInventory(warehouse.id, product.id, 50);

        const sale = await saleService.createSale({
            customerId:    customer.id,
            paymentMethod: "CASH",
            amountPaid:    3000,
            discount:      0,
            tax:           0,
            items: [{ productId: product.id, quantity: 2, unitPrice: 1500, discountAmount: 0 }],
        }, org.id, user.id);

        expect(sale?.reference).toMatch(/^SALE-/);
        expect(sale?.totalAmount).toBe(3000);
        expect(sale?.paymentStatus).toBe("PAID");

        const inv = await prisma.inventory.findFirst({ where: { productId: product.id } });
        expect(inv?.quantity).toBe(48); // 50 - 2
    });

    it("should generate an invoice automatically", async () => {
        const user      = await createTestUser();
        const org       = await createTestOrg();
        const warehouse = await createTestWarehouse(org.id);
        const product   = await createTestProduct(org.id);
        await createTestInventory(warehouse.id, product.id, 50);

        const sale = await saleService.createSale({
            paymentMethod: "CASH",
            amountPaid:    1500,
            discount:      0,
            tax:           0,
            items: [{ productId: product.id, quantity: 1, unitPrice: 1500, discountAmount: 0 }],
        }, org.id, user.id);

        expect(sale?.invoice).toBeDefined();
        expect(sale?.invoice?.number).toMatch(/^INV-/);
        expect(sale?.invoice?.status).toBe("PAID");
    });

    it("should create a delivery when delivery info is provided", async () => {
        const user      = await createTestUser();
        const org       = await createTestOrg();
        const warehouse = await createTestWarehouse(org.id);
        const product   = await createTestProduct(org.id);
        const customer  = await createTestCustomer(org.id);
        await createTestInventory(warehouse.id, product.id, 50);

        const sale = await saleService.createSale({
            customerId:    customer.id,
            paymentMethod: "BANK_TRANSFER",
            amountPaid:    0,
            discount:      0,
            tax:           0,
            items: [{ productId: product.id, quantity: 1, unitPrice: 1500, discountAmount: 0 }],
            delivery: {
                deliveryAddress: "12 Test Street",
                city:            "Lagos",
                state:           "Lagos State",
                deliveryFee:     500,
            },
        }, org.id, user.id);

        expect(sale?.delivery).toBeDefined();
        expect(sale?.delivery?.status).toBe("PENDING");
        expect(sale?.delivery?.deliveryAddress).toBe("12 Test Street");
    });

    it("should throw if stock is insufficient", async () => {
        const user      = await createTestUser();
        const org       = await createTestOrg();
        const warehouse = await createTestWarehouse(org.id);
        const product   = await createTestProduct(org.id);
        await createTestInventory(warehouse.id, product.id, 1);

        await expect(
            saleService.createSale({
                paymentMethod: "CASH",
                amountPaid:    0,
                discount:      0,
                tax:           0,
                items: [{ productId: product.id, quantity: 5, unitPrice: 1500, discountAmount: 0 }],
            }, org.id, user.id)
        ).rejects.toThrow("Insufficient stock");
    });

    it("should set paymentStatus to PARTIAL when amountPaid is less than total", async () => {
        const user      = await createTestUser();
        const org       = await createTestOrg();
        const warehouse = await createTestWarehouse(org.id);
        const product   = await createTestProduct(org.id);
        await createTestInventory(warehouse.id, product.id, 50);

        const sale = await saleService.createSale({
            paymentMethod: "CREDIT",
            amountPaid:    500,
            discount:      0,
            tax:           0,
            items: [{ productId: product.id, quantity: 1, unitPrice: 1500, discountAmount: 0 }],
        }, org.id, user.id);

        expect(sale?.paymentStatus).toBe("PARTIAL");
        expect(sale?.balanceDue).toBe(1000);
    });
});

describe("Sale Service — cancelSale()", () => {

    it("should restore inventory on cancellation", async () => {
        const user      = await createTestUser();
        const org       = await createTestOrg();
        const warehouse = await createTestWarehouse(org.id);
        const product   = await createTestProduct(org.id);
        await createTestInventory(warehouse.id, product.id, 50);

        const sale = await saleService.createSale({
            paymentMethod: "CASH",
            amountPaid:    1500,
            discount:      0,
            tax:           0,
            items: [{ productId: product.id, quantity: 5, unitPrice: 300, discountAmount: 0 }],
        }, org.id, user.id);

        await saleService.cancelSale(sale!.id, org.id, user.id);

        const inv = await prisma.inventory.findFirst({ where: { productId: product.id } });
        expect(inv?.quantity).toBe(50); // restored
    });

    it("should throw if sale is already cancelled", async () => {
        const user      = await createTestUser();
        const org       = await createTestOrg();
        const warehouse = await createTestWarehouse(org.id);
        const product   = await createTestProduct(org.id);
        await createTestInventory(warehouse.id, product.id, 50);

        const sale = await saleService.createSale({
            paymentMethod: "CASH",
            amountPaid:    1500,
            discount:      0,
            tax:           0,
            items: [{ productId: product.id, quantity: 1, unitPrice: 1500, discountAmount: 0 }],
        }, org.id, user.id);

        await saleService.cancelSale(sale!.id, org.id, user.id);

        await expect(
            saleService.cancelSale(sale!.id, org.id, user.id)
        ).rejects.toThrow("Sale is already cancelled");
    });
});

describe("Sale Service — updatePayment()", () => {

    it("should update payment status to PAID when fully paid", async () => {
        const user      = await createTestUser();
        const org       = await createTestOrg();
        const warehouse = await createTestWarehouse(org.id);
        const product   = await createTestProduct(org.id);
        await createTestInventory(warehouse.id, product.id, 50);

        const sale = await saleService.createSale({
            paymentMethod: "CREDIT",
            amountPaid:    0,
            discount:      0,
            tax:           0,
            items: [{ productId: product.id, quantity: 1, unitPrice: 1500, discountAmount: 0 }],
        }, org.id, user.id);

        const updated = await saleService.updatePayment(
            sale!.id,
            { amountPaid: 1500, paymentMethod: "CASH" },
            org.id, user.id
        );

        expect(updated.paymentStatus).toBe("PAID");
        expect(updated.balanceDue).toBe(0);
    });
});