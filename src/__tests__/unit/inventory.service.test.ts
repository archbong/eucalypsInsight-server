import { inventoryService } from "@v1/internal/inventory/inventory.service";
import { prisma } from "@lib/prisma";
import {
    createTestUser, createTestOrg, createTestProduct,
    createTestWarehouse, createTestInventory, cleanupTestData
} from "../helpers";

beforeEach(async () => await cleanupTestData());
afterAll(async  () => await cleanupTestData());

describe("Inventory Service — recordMovement()", () => {

    it("should increase stock on STOCK_IN", async () => {
        const user      = await createTestUser();
        const org       = await createTestOrg();
        const warehouse = await createTestWarehouse(org.id);
        const product   = await createTestProduct(org.id);
        await createTestInventory(warehouse.id, product.id, 50);

        await inventoryService.recordMovement(
            { type: "STOCK_IN", productId: product.id, quantity: 20 },
            org.id, user.id
        );

        const inv = await prisma.inventory.findFirst({ where: { productId: product.id } });
        expect(inv?.quantity).toBe(70);
    });

    it("should decrease stock on STOCK_OUT", async () => {
        const user      = await createTestUser();
        const org       = await createTestOrg();
        const warehouse = await createTestWarehouse(org.id);
        const product   = await createTestProduct(org.id);
        await createTestInventory(warehouse.id, product.id, 50);

        await inventoryService.recordMovement(
            { type: "STOCK_OUT", productId: product.id, quantity: 10 },
            org.id, user.id
        );

        const inv = await prisma.inventory.findFirst({ where: { productId: product.id } });
        expect(inv?.quantity).toBe(40);
    });

    it("should throw if stock is insufficient", async () => {
        const user      = await createTestUser();
        const org       = await createTestOrg();
        const warehouse = await createTestWarehouse(org.id);
        const product   = await createTestProduct(org.id);
        await createTestInventory(warehouse.id, product.id, 5);

        await expect(
            inventoryService.recordMovement(
                { type: "STOCK_OUT", productId: product.id, quantity: 10 },
                org.id, user.id
            )
        ).rejects.toThrow("Insufficient stock for this operation");
    });

    it("should create an inventory movement record", async () => {
        const user      = await createTestUser();
        const org       = await createTestOrg();
        const warehouse = await createTestWarehouse(org.id);
        const product   = await createTestProduct(org.id);
        await createTestInventory(warehouse.id, product.id, 50);

        await inventoryService.recordMovement(
            { type: "STOCK_IN", productId: product.id, quantity: 10, note: "Test movement" },
            org.id, user.id
        );

        const movements = await prisma.inventoryMovement.findMany({ where: { inventory: { productId: product.id } } });
        expect(movements.length).toBeGreaterThan(0);
        expect(movements[0].type).toBe("STOCK_IN");
    });
});

describe("Inventory Service — createPurchaseOrder()", () => {

    it("should create a purchase order with items", async () => {
        const user      = await createTestUser();
        const org       = await createTestOrg();
        const warehouse = await createTestWarehouse(org.id);
        const supplier  = await prisma.supplier.create({ data: { organizationId: org.id, name: "Supplier" } });
        const product   = await createTestProduct(org.id);

        const po = await inventoryService.createPurchaseOrder({
            supplierId: supplier.id,
            items: [{ productId: product.id, quantity: 10, costPrice: 1000 }],
        }, org.id, user.id);

        expect(po.items).toHaveLength(1);
        expect(po.totalAmount).toBe(10000);
        expect(po.reference).toMatch(/^PO-/);
    });
});