import bcrypt from "bcryptjs";
import { prisma } from "@lib/prisma";
import { generateAccessToken, generateRefreshToken } from "@shared/utils/token.util";

export const createTestOrg = async () => {
    const org = await prisma.organization.create({
        data: { name: "Test Org", slug: `test-org-${Date.now()}` },
    });
    return org;
};

export const createTestUser = async (overrides: Partial<{
    email: string;
    firstName: string;
    lastName: string;
}> = {}) => {
    const hashedPassword = await bcrypt.hash("Password@123", 10);
    return prisma.user.create({
        data: {
            email:          overrides.email     ?? `test-${Date.now()}@test.com`,
            firstName:      overrides.firstName ?? "Test",
            lastName:       overrides.lastName  ?? "User",
            hashedPassword,
            emailVerified:  true,
        },
    });
};

export const createTestMember = async (
    orgId:  string,
    userId: string,
    role:   "OWNER" | "ADMIN" | "MEMBER" | "VIEWER" = "OWNER"
) => {
    return prisma.organizationMember.create({
        data: { organizationId: orgId, userId, role },
    });
};

export const getAccessToken = (userId: string, email: string) => {
    return generateAccessToken({ userId, email });
};

export const createTestWarehouse = async (organizationId: string) => {
    return prisma.warehouse.create({
        data: {
            organizationId,
            name:    "Test Warehouse",
            city:    "Lagos",
            state:   "Lagos State",
            country: "Nigeria",
        },
    });
};

export const createTestCategory = async (organizationId: string) => {
    return prisma.category.create({
        data: {
            organizationId,
            name: `Category-${Date.now()}`,
        },
    });
};

export const createTestSupplier = async (organizationId: string) => {
    return prisma.supplier.create({
        data: {
            organizationId,
            name:  `Supplier-${Date.now()}`,
            email: `supplier-${Date.now()}@test.com`,
        },
    });
};

export const createTestProduct = async (
    organizationId: string,
    categoryId?:    string,
    supplierId?:    string
) => {
    return prisma.product.create({
        data: {
            organizationId,
            name:         `Product-${Date.now()}`,
            sku:          `SKU-${Date.now()}`,
            costPrice:    1000,
            sellingPrice: 1500,
            categoryId,
            supplierId,
        },
    });
};

export const createTestInventory = async (
    warehouseId: string,
    productId:   string,
    quantity:    number = 100
) => {
    return prisma.inventory.create({
        data: { warehouseId, productId, quantity, lowStockAlert: 10, reorderPoint: 5 },
    });
};

export const createTestCustomer = async (organizationId: string) => {
    return prisma.customer.create({
        data: {
            organizationId,
            firstName: "Test",
            lastName:  "Customer",
            email:     `customer-${Date.now()}@test.com`,
            phone:     "+2348012345678",
            type:      "REGISTERED",
        },
    });
};

export const createTestPlan = async () => {
    return prisma.plan.create({
        data: {
            name:                `Plan-${Date.now()}`,
            monthlyPriceInCents: 500000,
            yearlyPriceInCents:  5000000,
            maxMembers:          5,
            maxProjects:         10,
        },
    });
};

export const cleanupTestData = async () => {
    await prisma.$transaction([
        prisma.inventoryMovement.deleteMany(),
        prisma.inventory.deleteMany(),
        prisma.saleInvoice.deleteMany(),
        prisma.delivery.deleteMany(),
        prisma.saleItem.deleteMany(),
        prisma.sale.deleteMany(),
        prisma.customer.deleteMany(),
        prisma.stockTransferItem.deleteMany(),
        prisma.stockTransfer.deleteMany(),
        prisma.purchaseOrderItem.deleteMany(),
        prisma.purchaseOrder.deleteMany(),
        prisma.productVariant.deleteMany(),
        prisma.productMedia.deleteMany(),
        prisma.product.deleteMany(),
        prisma.category.deleteMany(),
        prisma.supplier.deleteMany(),
        prisma.warehouse.deleteMany(),
        prisma.invoice.deleteMany(),
        prisma.subscription.deleteMany(),
        prisma.plan.deleteMany(),
        prisma.auditLog.deleteMany(),
        prisma.invite.deleteMany(),
        prisma.organizationMember.deleteMany(),
        prisma.session.deleteMany(),
        prisma.organization.deleteMany(),
        prisma.user.deleteMany(),
    ]);
};