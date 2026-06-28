"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const dotenv_1 = __importDefault(require("dotenv"));
dotenv_1.default.config();
const client_1 = require("@prisma/client");
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma_1 = require("@lib/prisma");
async function main() {
    console.log("🌱 Seeding database...");
    // ── Clean existing data ───────────────────────────────────────────────────
    await prisma_1.prisma.$transaction([
        prisma_1.prisma.inventoryMovement.deleteMany(),
        prisma_1.prisma.inventory.deleteMany(),
        prisma_1.prisma.stockTransferItem.deleteMany(),
        prisma_1.prisma.stockTransfer.deleteMany(),
        prisma_1.prisma.purchaseOrderItem.deleteMany(),
        prisma_1.prisma.purchaseOrder.deleteMany(),
        prisma_1.prisma.saleInvoice.deleteMany(),
        prisma_1.prisma.delivery.deleteMany(),
        prisma_1.prisma.saleItem.deleteMany(),
        prisma_1.prisma.sale.deleteMany(),
        prisma_1.prisma.customer.deleteMany(),
        prisma_1.prisma.productMedia.deleteMany(),
        prisma_1.prisma.productVariant.deleteMany(),
        prisma_1.prisma.product.deleteMany(),
        prisma_1.prisma.category.deleteMany(),
        prisma_1.prisma.supplier.deleteMany(),
        prisma_1.prisma.warehouse.deleteMany(),
        prisma_1.prisma.invoice.deleteMany(),
        prisma_1.prisma.subscription.deleteMany(),
        prisma_1.prisma.plan.deleteMany(),
        prisma_1.prisma.auditLog.deleteMany(),
        prisma_1.prisma.invite.deleteMany(),
        prisma_1.prisma.organizationMember.deleteMany(),
        prisma_1.prisma.session.deleteMany(),
        prisma_1.prisma.organization.deleteMany(),
        prisma_1.prisma.user.deleteMany(),
        prisma_1.prisma.notification.deleteMany(),
        prisma_1.prisma.blogComment.deleteMany(),
        prisma_1.prisma.blogPostTag.deleteMany(),
        prisma_1.prisma.blogPost.deleteMany(),
        prisma_1.prisma.blogTag.deleteMany(),
        prisma_1.prisma.blogCategory.deleteMany(),
        prisma_1.prisma.newsletterSubscriber.deleteMany(),
    ]);
    console.log("✅ Cleaned existing data");
    // ── Plans ─────────────────────────────────────────────────────────────────
    const freePlan = await prisma_1.prisma.plan.create({
        data: {
            name: "Free",
            description: "Try our product for your business",
            monthlyPriceInCents: 0,
            yearlyPriceInCents: 0,
            maxMembers: 3,
            maxProjects: 5,
            isActive: true,
        },
    });
    const starterPlan = await prisma_1.prisma.plan.create({
        data: {
            name: "Starter",
            description: "Perfect for small businesses just getting started",
            monthlyPriceInCents: 100000, // ₦10,000/month
            yearlyPriceInCents: 1200000, // ₦120,000/year
            maxMembers: 3,
            maxProjects: 5,
            isActive: true,
        },
    });
    const proPlan = await prisma_1.prisma.plan.create({
        data: {
            name: "Pro",
            description: "For growing businesses that need more power",
            monthlyPriceInCents: 1500000, // ₦15,000/month
            yearlyPriceInCents: 15000000, // ₦150,000/year
            maxMembers: 10,
            maxProjects: 50,
            isActive: true,
        },
    });
    const enterprisePlan = await prisma_1.prisma.plan.create({
        data: {
            name: "Enterprise",
            description: "For large organizations with advanced needs",
            monthlyPriceInCents: 5000000, // ₦50,000/month
            yearlyPriceInCents: 50000000, // ₦500,000/year
            maxMembers: 100,
            maxProjects: 999,
            isActive: true,
        },
    });
    console.log("✅ Plans seeded");
    // ── Users ─────────────────────────────────────────────────────────────────
    const hashedPassword = await bcryptjs_1.default.hash("Password@123", 12);
    const ownerUser = await prisma_1.prisma.user.create({
        data: {
            firstName: "Chukwuemeka",
            lastName: "Okafor",
            email: "owner@acmebiz.com",
            hashedPassword,
            emailVerified: true,
        },
    });
    const adminUser = await prisma_1.prisma.user.create({
        data: {
            firstName: "Amara",
            lastName: "Nwosu",
            email: "admin@acmebiz.com",
            hashedPassword,
            emailVerified: true,
        },
    });
    const memberUser = await prisma_1.prisma.user.create({
        data: {
            firstName: "Biodun",
            lastName: "Adeleke",
            email: "member@acmebiz.com",
            hashedPassword,
            emailVerified: true,
        },
    });
    console.log("✅ Users seeded");
    // ── Organization ──────────────────────────────────────────────────────────
    const org = await prisma_1.prisma.organization.create({
        data: {
            name: "Acme Business Ltd",
            slug: "acme-business",
            description: "Research and Development",
            email: "info@acme-business.com",
            contact: "+2348119959625",
            location: "Rivers",
            country: "Nigeria"
        },
    });
    // ── Organization Members ──────────────────────────────────────────────────
    await prisma_1.prisma.organizationMember.createMany({
        data: [
            { organizationId: org.id, userId: ownerUser.id, role: client_1.Role.OWNER },
            { organizationId: org.id, userId: adminUser.id, role: client_1.Role.ADMIN },
            { organizationId: org.id, userId: memberUser.id, role: client_1.Role.MEMBER },
        ],
    });
    console.log("✅ Organization and members seeded");
    // ── Subscription ──────────────────────────────────────────────────────────
    const periodStart = new Date();
    const periodEnd = new Date();
    periodEnd.setMonth(periodEnd.getMonth() + 1);
    await prisma_1.prisma.subscription.create({
        data: {
            organizationId: org.id,
            planId: proPlan.id,
            status: client_1.SubscriptionStatus.ACTIVE,
            billingInterval: client_1.BillingInterval.MONTHLY,
            currentPeriodStart: periodStart,
            currentPeriodEnd: periodEnd,
        },
    });
    console.log("✅ Subscription seeded");
    // ── Warehouse ─────────────────────────────────────────────────────────────
    const warehouse = await prisma_1.prisma.warehouse.create({
        data: {
            organizationId: org.id,
            name: "Main Warehouse",
            address: "12 Industrial Avenue",
            city: "Port Harcourt",
            state: "Rivers State",
            country: "Nigeria",
            phone: "+2348012345678",
            email: "warehouse@acmebiz.com",
            valuationMethod: client_1.InventoryValuationMethod.AVERAGE_COST,
        },
    });
    console.log("✅ Warehouse seeded");
    // ── Categories ────────────────────────────────────────────────────────────
    const electronicsCategory = await prisma_1.prisma.category.create({
        data: {
            organizationId: org.id,
            name: "Electronics",
            description: "Electronic devices and accessories",
        },
    });
    const accessoriesCategory = await prisma_1.prisma.category.create({
        data: {
            organizationId: org.id,
            name: "Accessories",
            description: "Device accessories",
            parentId: electronicsCategory.id,
        },
    });
    const foodCategory = await prisma_1.prisma.category.create({
        data: {
            organizationId: org.id,
            name: "Food & Beverages",
            description: "Food and drink products",
        },
    });
    const officeCategory = await prisma_1.prisma.category.create({
        data: {
            organizationId: org.id,
            name: "Office Supplies",
            description: "Office stationery and supplies",
        },
    });
    console.log("✅ Categories seeded");
    // ── Suppliers ─────────────────────────────────────────────────────────────
    const techSupplier = await prisma_1.prisma.supplier.create({
        data: {
            organizationId: org.id,
            name: "TechZone Distributors",
            email: "sales@techzone.ng",
            phone: "+2348098765432",
            address: "45 Computer Village",
            city: "Lagos",
            state: "Lagos State",
            contactName: "Emeka Obi",
            notes: "Best prices on bulk electronics",
        },
    });
    const foodSupplier = await prisma_1.prisma.supplier.create({
        data: {
            organizationId: org.id,
            name: "FreshFarm Supplies",
            email: "orders@freshfarm.ng",
            phone: "+2348076543210",
            address: "8 Market Road",
            city: "Ibadan",
            state: "Oyo State",
            contactName: "Funke Adeyemi",
        },
    });
    console.log("✅ Suppliers seeded");
    // ── Products ──────────────────────────────────────────────────────────────
    const laptop = await prisma_1.prisma.product.create({
        data: {
            organizationId: org.id,
            name: "HP Laptop 15-inch",
            description: "HP laptop with Intel Core i5, 8GB RAM, 512GB SSD",
            sku: "HP-LAPTOP-15",
            barcode: "1234567890123",
            unit: "piece",
            costPrice: 350000,
            sellingPrice: 450000,
            categoryId: electronicsCategory.id,
            supplierId: techSupplier.id,
        },
    });
    const phone = await prisma_1.prisma.product.create({
        data: {
            organizationId: org.id,
            name: "Samsung Galaxy A54",
            description: "Samsung smartphone with 6GB RAM, 128GB storage",
            sku: "SAM-A54-128",
            barcode: "1234567890124",
            unit: "piece",
            costPrice: 180000,
            sellingPrice: 230000,
            categoryId: electronicsCategory.id,
            supplierId: techSupplier.id,
            variants: {
                create: [
                    {
                        name: "Black / 128GB",
                        sku: "SAM-A54-128-BLK",
                        costPrice: 180000,
                        sellingPrice: 230000,
                        attributes: { color: "Black", storage: "128GB" },
                    },
                    {
                        name: "White / 128GB",
                        sku: "SAM-A54-128-WHT",
                        costPrice: 180000,
                        sellingPrice: 235000,
                        attributes: { color: "White", storage: "128GB" },
                    },
                ],
            },
        },
        include: { variants: true },
    });
    const usbCable = await prisma_1.prisma.product.create({
        data: {
            organizationId: org.id,
            name: "USB-C Charging Cable",
            description: "Fast charging USB-C cable, 2 meters",
            sku: "USB-C-2M",
            unit: "piece",
            costPrice: 1500,
            sellingPrice: 3000,
            categoryId: accessoriesCategory.id,
            supplierId: techSupplier.id,
        },
    });
    const riceProduct = await prisma_1.prisma.product.create({
        data: {
            organizationId: org.id,
            name: "Basmati Rice 5kg",
            description: "Premium long grain basmati rice",
            sku: "RICE-BAS-5KG",
            unit: "bag",
            costPrice: 4500,
            sellingPrice: 6500,
            categoryId: foodCategory.id,
            supplierId: foodSupplier.id,
        },
    });
    const printer = await prisma_1.prisma.product.create({
        data: {
            organizationId: org.id,
            name: "HP LaserJet Printer",
            description: "Wireless laser printer for office use",
            sku: "HP-LASERJET-PRO",
            unit: "piece",
            costPrice: 75000,
            sellingPrice: 95000,
            categoryId: officeCategory.id,
            supplierId: techSupplier.id,
        },
    });
    console.log("✅ Products seeded");
    // ── Inventory ─────────────────────────────────────────────────────────────
    const laptopInventory = await prisma_1.prisma.inventory.create({
        data: {
            warehouseId: warehouse.id,
            productId: laptop.id,
            quantity: 25,
            lowStockAlert: 5,
            reorderPoint: 10,
        },
    });
    const phoneInventoryBlack = await prisma_1.prisma.inventory.create({
        data: {
            warehouseId: warehouse.id,
            productId: phone.id,
            variantId: phone.variants[0].id,
            quantity: 50,
            lowStockAlert: 10,
            reorderPoint: 20,
        },
    });
    const phoneInventoryWhite = await prisma_1.prisma.inventory.create({
        data: {
            warehouseId: warehouse.id,
            productId: phone.id,
            variantId: phone.variants[1].id,
            quantity: 30,
            lowStockAlert: 10,
            reorderPoint: 15,
        },
    });
    const cableInventory = await prisma_1.prisma.inventory.create({
        data: {
            warehouseId: warehouse.id,
            productId: usbCable.id,
            quantity: 200,
            lowStockAlert: 30,
            reorderPoint: 50,
        },
    });
    const riceInventory = await prisma_1.prisma.inventory.create({
        data: {
            warehouseId: warehouse.id,
            productId: riceProduct.id,
            quantity: 100,
            lowStockAlert: 20,
            reorderPoint: 30,
        },
    });
    const printerInventory = await prisma_1.prisma.inventory.create({
        data: {
            warehouseId: warehouse.id,
            productId: printer.id,
            quantity: 8,
            lowStockAlert: 3,
            reorderPoint: 5,
        },
    });
    // ── Inventory Movements (initial stock in) ────────────────────────────────
    await prisma_1.prisma.inventoryMovement.createMany({
        data: [
            {
                inventoryId: laptopInventory.id,
                type: "STOCK_IN",
                quantity: 25,
                costPrice: 350000,
                note: "Initial stock",
                createdById: ownerUser.id,
            },
            {
                inventoryId: phoneInventoryBlack.id,
                type: "STOCK_IN",
                quantity: 50,
                costPrice: 180000,
                note: "Initial stock",
                createdById: ownerUser.id,
            },
            {
                inventoryId: phoneInventoryWhite.id,
                type: "STOCK_IN",
                quantity: 30,
                costPrice: 180000,
                note: "Initial stock",
                createdById: ownerUser.id,
            },
            {
                inventoryId: cableInventory.id,
                type: "STOCK_IN",
                quantity: 200,
                costPrice: 1500,
                note: "Initial stock",
                createdById: ownerUser.id,
            },
            {
                inventoryId: riceInventory.id,
                type: "STOCK_IN",
                quantity: 100,
                costPrice: 4500,
                note: "Initial stock",
                createdById: ownerUser.id,
            },
            {
                inventoryId: printerInventory.id,
                type: "STOCK_IN",
                quantity: 8,
                costPrice: 75000,
                note: "Initial stock",
                createdById: ownerUser.id,
            },
        ],
    });
    console.log("✅ Inventory seeded");
    // ── Purchase Order ────────────────────────────────────────────────────────
    const expectedAt = new Date();
    expectedAt.setDate(expectedAt.getDate() + 7);
    await prisma_1.prisma.purchaseOrder.create({
        data: {
            reference: "PO-SEED-001",
            organizationId: org.id,
            warehouseId: warehouse.id,
            supplierId: techSupplier.id,
            status: client_1.PurchaseOrderStatus.SENT,
            notes: "Restocking laptops and cables",
            totalAmount: 3650000,
            expectedAt,
            createdById: ownerUser.id,
            items: {
                create: [
                    {
                        productId: laptop.id,
                        quantity: 10,
                        costPrice: 350000,
                        totalAmount: 3500000,
                    },
                    {
                        productId: usbCable.id,
                        quantity: 100,
                        costPrice: 1500,
                        totalAmount: 150000,
                    },
                ],
            },
        },
    });
    console.log("✅ Purchase order seeded");
    // ── Customers ─────────────────────────────────────────────────────────────
    const registeredCustomer = await prisma_1.prisma.customer.create({
        data: {
            organizationId: org.id,
            type: client_1.CustomerType.REGISTERED,
            firstName: "Tunde",
            lastName: "Bakare",
            email: "tunde.bakare@gmail.com",
            phone: "+2348055551234",
            address: "24 Rumuola Road",
            city: "Port Harcourt",
            state: "Rivers State",
        },
    });
    const walkInCustomer = await prisma_1.prisma.customer.create({
        data: {
            organizationId: org.id,
            type: client_1.CustomerType.WALK_IN,
            firstName: "Walk-in",
            lastName: "Customer",
        },
    });
    console.log("✅ Customers seeded");
    // ── Sales ─────────────────────────────────────────────────────────────────
    // Sale 1 — Completed cash sale
    const sale1 = await prisma_1.prisma.sale.create({
        data: {
            reference: "SALE-SEED-001",
            organizationId: org.id,
            warehouseId: warehouse.id,
            customerId: registeredCustomer.id,
            createdById: memberUser.id,
            paymentMethod: client_1.PaymentMethod.CASH,
            paymentStatus: client_1.PaymentStatus.PAID,
            status: client_1.SaleStatus.COMPLETED,
            subTotal: 453000,
            discountAmount: 3000,
            taxAmount: 0,
            totalAmount: 450000,
            amountPaid: 450000,
            balanceDue: 0,
            items: {
                create: [
                    {
                        productId: laptop.id,
                        quantity: 1,
                        unitPrice: 450000,
                        discountAmount: 3000,
                        totalAmount: 447000,
                    },
                    {
                        productId: usbCable.id,
                        quantity: 2,
                        unitPrice: 3000,
                        discountAmount: 0,
                        totalAmount: 6000,
                    },
                ],
            },
        },
    });
    await prisma_1.prisma.saleInvoice.create({
        data: {
            number: "INV-0001",
            saleId: sale1.id,
            organizationId: org.id,
            status: client_1.InvoiceStatus.PAID,
            issueDate: new Date(),
        },
    });
    // Deduct inventory for sale 1
    await prisma_1.prisma.inventory.update({
        where: { id: laptopInventory.id },
        data: { quantity: { decrement: 1 } },
    });
    await prisma_1.prisma.inventory.update({
        where: { id: cableInventory.id },
        data: { quantity: { decrement: 2 } },
    });
    await prisma_1.prisma.inventoryMovement.createMany({
        data: [
            {
                inventoryId: laptopInventory.id,
                type: "STOCK_OUT",
                quantity: 1,
                costPrice: 450000,
                reference: "SALE-SEED-001",
                note: "Sale",
                createdById: memberUser.id,
            },
            {
                inventoryId: cableInventory.id,
                type: "STOCK_OUT",
                quantity: 2,
                costPrice: 3000,
                reference: "SALE-SEED-001",
                note: "Sale",
                createdById: memberUser.id,
            },
        ],
    });
    // Sale 2 — Pending credit sale with delivery
    const sale2 = await prisma_1.prisma.sale.create({
        data: {
            reference: "SALE-SEED-002",
            organizationId: org.id,
            warehouseId: warehouse.id,
            customerId: registeredCustomer.id,
            createdById: memberUser.id,
            paymentMethod: client_1.PaymentMethod.BANK_TRANSFER,
            paymentStatus: client_1.PaymentStatus.PARTIAL,
            status: client_1.SaleStatus.PENDING,
            subTotal: 230000,
            discountAmount: 0,
            taxAmount: 0,
            totalAmount: 230000,
            amountPaid: 100000,
            balanceDue: 130000,
            items: {
                create: [
                    {
                        productId: phone.id,
                        variantId: phone.variants[0].id,
                        quantity: 1,
                        unitPrice: 230000,
                        discountAmount: 0,
                        totalAmount: 230000,
                    },
                ],
            },
        },
    });
    await prisma_1.prisma.saleInvoice.create({
        data: {
            number: "INV-0002",
            saleId: sale2.id,
            organizationId: org.id,
            status: client_1.InvoiceStatus.ISSUED,
            issueDate: new Date(),
            dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
        },
    });
    await prisma_1.prisma.delivery.create({
        data: {
            saleId: sale2.id,
            customerId: registeredCustomer.id,
            status: client_1.DeliveryStatus.PROCESSING,
            deliveryAddress: "24 Rumuola Road",
            city: "Port Harcourt",
            state: "Rivers State",
            deliveryFee: 1500,
            assignedToId: memberUser.id,
            estimatedAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
        },
    });
    // Deduct inventory for sale 2
    await prisma_1.prisma.inventory.update({
        where: { id: phoneInventoryBlack.id },
        data: { quantity: { decrement: 1 } },
    });
    await prisma_1.prisma.inventoryMovement.create({
        data: {
            inventoryId: phoneInventoryBlack.id,
            type: "STOCK_OUT",
            quantity: 1,
            costPrice: 230000,
            reference: "SALE-SEED-002",
            note: "Sale",
            createdById: memberUser.id,
        },
    });
    // Sale 3 — Walk-in POS sale
    const sale3 = await prisma_1.prisma.sale.create({
        data: {
            reference: "SALE-SEED-003",
            organizationId: org.id,
            warehouseId: warehouse.id,
            customerId: walkInCustomer.id,
            createdById: memberUser.id,
            paymentMethod: client_1.PaymentMethod.POS_TERMINAL,
            paymentStatus: client_1.PaymentStatus.PAID,
            status: client_1.SaleStatus.COMPLETED,
            subTotal: 19500,
            discountAmount: 0,
            taxAmount: 0,
            totalAmount: 19500,
            amountPaid: 19500,
            balanceDue: 0,
            items: {
                create: [
                    {
                        productId: riceProduct.id,
                        quantity: 3,
                        unitPrice: 6500,
                        discountAmount: 0,
                        totalAmount: 19500,
                    },
                ],
            },
        },
    });
    await prisma_1.prisma.saleInvoice.create({
        data: {
            number: "INV-0003",
            saleId: sale3.id,
            organizationId: org.id,
            status: client_1.InvoiceStatus.PAID,
            issueDate: new Date(),
        },
    });
    await prisma_1.prisma.inventory.update({
        where: { id: riceInventory.id },
        data: { quantity: { decrement: 3 } },
    });
    await prisma_1.prisma.inventoryMovement.create({
        data: {
            inventoryId: riceInventory.id,
            type: "STOCK_OUT",
            quantity: 3,
            costPrice: 6500,
            reference: "SALE-SEED-003",
            note: "Sale",
            createdById: memberUser.id,
        },
    });
    console.log("✅ Sales, invoices and deliveries seeded");
    // ── Stock Transfers ──────────────────────────────────────────────────────
    const stockTransfer = await prisma_1.prisma.stockTransfer.create({
        data: {
            fromWarehouseId: warehouse.id,
            toWarehouseId: warehouse.id, // For simplicity, transferring within same warehouse
            status: client_1.StockTransferStatus.SENT,
            note: "Sample stock transfer for demonstration",
            createdById: ownerUser.id,
            items: {
                create: [
                    {
                        productId: laptop.id,
                        quantity: 2,
                    },
                    {
                        productId: usbCable.id,
                        quantity: 10,
                    },
                ],
            },
        },
    });
    console.log("✅ Stock transfers seeded");
    // ── Blog Content ─────────────────────────────────────────────────────────
    const techCategory = await prisma_1.prisma.blogCategory.create({
        data: {
            name: "Technology",
            slug: "technology",
            description: "Latest tech news and updates",
            organizationId: org.id,
        },
    });
    const businessCategory = await prisma_1.prisma.blogCategory.create({
        data: {
            name: "Business",
            slug: "business",
            description: "Business insights and strategies",
            organizationId: org.id,
        },
    });
    const techTag = await prisma_1.prisma.blogTag.create({
        data: {
            name: "Software",
            slug: "software",
            organizationId: org.id,
        },
    });
    const businessTag = await prisma_1.prisma.blogTag.create({
        data: {
            name: "Entrepreneurship",
            slug: "entrepreneurship",
            organizationId: org.id,
        },
    });
    const blogPost = await prisma_1.prisma.blogPost.create({
        data: {
            title: "Getting Started with Inventory Management",
            slug: "getting-started-with-inventory-management",
            excerpt: "Learn how to effectively manage your inventory with our platform",
            content: "This is a comprehensive guide on inventory management best practices...",
            status: client_1.PostStatus.PUBLISHED,
            isFeatured: true,
            publishedAt: new Date(),
            organizationId: org.id,
            authorId: ownerUser.id,
            categoryId: businessCategory.id,
            tags: {
                create: [{ tagId: businessTag.id }],
            },
        },
    });
    const techPost = await prisma_1.prisma.blogPost.create({
        data: {
            title: "The Future of E-commerce Technology",
            slug: "future-of-ecommerce-technology",
            excerpt: "Exploring emerging technologies in e-commerce",
            content: "E-commerce is evolving rapidly with new technologies...",
            status: client_1.PostStatus.PUBLISHED,
            publishedAt: new Date(Date.now() - 86400000), // Yesterday
            organizationId: org.id,
            authorId: adminUser.id,
            categoryId: techCategory.id,
            tags: {
                create: [{ tagId: techTag.id }],
            },
        },
    });
    await prisma_1.prisma.blogComment.create({
        data: {
            content: "Great article! Very helpful for our business.",
            status: client_1.CommentStatus.APPROVED,
            postId: blogPost.id,
            userId: memberUser.id,
        },
    });
    await prisma_1.prisma.newsletterSubscriber.create({
        data: {
            email: "subscriber@example.com",
            firstName: "John",
            isConfirmed: true,
            unsubscribeToken: "unsubscribe-token-123",
            organizationId: org.id,
        },
    });
    console.log("✅ Blog content and newsletter subscribers seeded");
    // ── Notifications ────────────────────────────────────────────────────────
    await prisma_1.prisma.notification.createMany({
        data: [
            {
                type: client_1.NotificationType.SYSTEM_ALERT,
                title: "Welcome to Acme Business Platform",
                message: "Your account has been successfully created. Start by setting up your organization.",
                organizationId: org.id,
                userId: ownerUser.id,
                priority: client_1.NotificationPriority.MEDIUM,
                actionUrl: "/dashboard/org/setup",
                actionLabel: "Setup Organization",
            },
            {
                type: client_1.NotificationType.LOW_STOCK,
                title: "Low Stock Alert",
                message: "Laptop inventory is running low. Current stock: 5 units",
                data: JSON.stringify({
                    productId: laptop.id,
                    currentStock: 5,
                    threshold: 10,
                }),
                organizationId: org.id,
                userId: adminUser.id,
                priority: client_1.NotificationPriority.HIGH,
                actionUrl: `/dashboard/inventory/${laptop.id}`,
                actionLabel: "View Inventory",
            },
            {
                type: client_1.NotificationType.SYSTEM_ALERT,
                title: "Monthly Report Due",
                message: "Your monthly sales report is due in 3 days",
                organizationId: org.id,
                userId: memberUser.id,
                priority: client_1.NotificationPriority.MEDIUM,
                expiresAt: new Date(Date.now() + 3 * 86400000), // 3 days from now
            },
            {
                type: client_1.NotificationType.SYSTEM_ALERT,
                title: "New Feature: Advanced Analytics",
                message: "We've launched advanced analytics dashboard. Check it out!",
                organizationId: org.id,
                userId: ownerUser.id,
                priority: client_1.NotificationPriority.LOW,
                isRead: true,
                readAt: new Date(),
            },
            {
                type: client_1.NotificationType.SYSTEM_ALERT,
                title: "New Message from Support",
                message: "We've received your inquiry and will respond within 24 hours",
                organizationId: org.id,
                userId: adminUser.id,
                priority: client_1.NotificationPriority.MEDIUM,
            },
        ],
    });
    console.log("✅ Notifications seeded");
    // ── Audit Logs ────────────────────────────────────────────────────────────
    await prisma_1.prisma.auditLog.createMany({
        data: [
            {
                organizationId: org.id,
                userId: ownerUser.id,
                action: "LOGIN",
                entity: "User",
                entityId: ownerUser.id,
                ipAddress: "127.0.0.1",
            },
            {
                organizationId: org.id,
                userId: ownerUser.id,
                action: "CREATED",
                entity: "Organization",
                entityId: org.id,
            },
            {
                organizationId: org.id,
                userId: ownerUser.id,
                action: "CREATED",
                entity: "Warehouse",
                entityId: warehouse.id,
            },
            {
                organizationId: org.id,
                userId: adminUser.id,
                action: "CREATED",
                entity: "Product",
                entityId: laptop.id,
            },
            {
                organizationId: org.id,
                userId: memberUser.id,
                action: "CREATED",
                entity: "Sale",
                entityId: sale1.id,
            },
            {
                organizationId: org.id,
                userId: memberUser.id,
                action: "CREATED",
                entity: "Sale",
                entityId: sale2.id,
            },
            {
                organizationId: org.id,
                userId: ownerUser.id,
                action: "CREATED",
                entity: "BlogPost",
                entityId: blogPost.id,
            },
            {
                organizationId: org.id,
                userId: adminUser.id,
                action: "CREATED",
                entity: "Notification",
                entityId: "notification-1",
            },
        ],
    });
    console.log("✅ Audit logs seeded");
    console.log("\n🎉 Database seeded successfully!");
    console.log("\n📋 Login Credentials:");
    console.log("   Owner  → owner@acmebiz.com  / Password@123");
    console.log("   Admin  → admin@acmebiz.com  / Password@123");
    console.log("   Member → member@acmebiz.com / Password@123");
    console.log("\n🏢 Organization slug: acme-business");
    console.log("\n📊 Sample Data Created:");
    console.log("   • 3 Plans (Starter, Pro, Enterprise)");
    console.log("   • 3 Users with different roles");
    console.log("   • 1 Organization with members");
    console.log("   • 1 Subscription");
    console.log("   • 1 Warehouse");
    console.log("   • 4 Categories");
    console.log("   • 2 Suppliers");
    console.log("   • 5 Products (with variants)");
    console.log("   • 6 Inventory items");
    console.log("   • 6 Inventory movements");
    console.log("   • 1 Purchase order");
    console.log("   • 2 Customers");
    console.log("   • 3 Sales with invoices");
    console.log("   • 1 Delivery");
    console.log("   • 1 Stock transfer");
    console.log("   • 2 Blog categories");
    console.log("   • 2 Blog tags");
    console.log("   • 2 Blog posts");
    console.log("   • 1 Blog comment");
    console.log("   • 1 Newsletter subscriber");
    console.log("   • 5 Notifications");
    console.log("   • 8 Audit logs");
}
main()
    .catch((e) => {
    console.error("❌ Seed failed:", e);
    process.exit(1);
})
    .finally(async () => {
    await prisma_1.prisma.$disconnect();
    console.log("Disconnected ");
});
