import dotenv from "dotenv";
dotenv.config();
import {
  Role,
  InventoryValuationMethod,
  BillingInterval,
  SubscriptionStatus,
  CustomerType,
  PaymentMethod,
  SaleStatus,
  PaymentStatus,
  InvoiceStatus,
  DeliveryStatus,
  PurchaseOrderStatus,
  PostStatus,
  CommentStatus,
  NotificationType,
  NotificationPriority,
  StockTransferStatus,
} from "@prisma/client";
import bcrypt from "bcryptjs";
import crypto from "crypto";
import { prisma } from "@lib/prisma";

async function main() {
  console.log("🌱 Seeding database...");

  // ── Clean existing data ───────────────────────────────────────────────────
  await prisma.$transaction([
    prisma.inventoryMovement.deleteMany(),
    prisma.inventory.deleteMany(),
    prisma.stockTransferItem.deleteMany(),
    prisma.stockTransfer.deleteMany(),
    prisma.purchaseOrderItem.deleteMany(),
    prisma.purchaseOrder.deleteMany(),
    prisma.saleInvoice.deleteMany(),
    prisma.delivery.deleteMany(),
    prisma.saleItem.deleteMany(),
    prisma.sale.deleteMany(),
    prisma.customer.deleteMany(),
    prisma.productMedia.deleteMany(),
    prisma.productVariant.deleteMany(),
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
    prisma.notification.deleteMany(),
    prisma.blogComment.deleteMany(),
    prisma.blogPostTag.deleteMany(),
    prisma.blogPost.deleteMany(),
    prisma.blogTag.deleteMany(),
    prisma.blogCategory.deleteMany(),
    prisma.newsletterSubscriber.deleteMany(),
  ]);

  console.log("✅ Cleaned existing data");

  // ── Plans ─────────────────────────────────────────────────────────────────
  const freePlan = await prisma.plan.create({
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

  const starterPlan = await prisma.plan.create({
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

  const growthPlan = await prisma.plan.create({
    data: {
      name: "Growth",
      description: "For growing businesses that need more power",
      monthlyPriceInCents: 1500000, // ₦15,000/month
      yearlyPriceInCents: 15000000, // ₦150,000/year
      maxMembers: 10,
      maxProjects: 50,
      isActive: true,
    },
  });

  const enterprisePlan = await prisma.plan.create({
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
  const hashedPassword = await bcrypt.hash("Password@123", 12);

  const ownerUser = await prisma.user.create({
    data: {
      firstName: "Chukwuemeka",
      lastName: "Okafor",
      email: "owner@acmebiz.com",
      hashedPassword,
      emailVerified: true,
    },
  });

  const adminUser = await prisma.user.create({
    data: {
      firstName: "Amara",
      lastName: "Nwosu",
      email: "admin@acmebiz.com",
      hashedPassword,
      emailVerified: true,
    },
  });

  const memberUser = await prisma.user.create({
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
  const org = await prisma.organization.create({
    data: {
      name: "Acme Business Ltd",
      slug: "acme-business",
      description: "Research and Development",
      email: "info@acme-business.com",
      contact: "+2348119959625",
      location: "Rivers",
      country: "Nigeria",
    },
  });

  // ── Organization Members ──────────────────────────────────────────────────
  await prisma.organizationMember.createMany({
    data: [
      { organizationId: org.id, userId: ownerUser.id, role: Role.OWNER },
      { organizationId: org.id, userId: adminUser.id, role: Role.ADMIN },
      { organizationId: org.id, userId: memberUser.id, role: Role.MEMBER },
    ],
  });

  console.log("✅ Organization and members seeded");

  // ── Subscription ──────────────────────────────────────────────────────────
  const periodStart = new Date();
  const periodEnd = new Date();
  periodEnd.setMonth(periodEnd.getMonth() + 1);

  await prisma.subscription.create({
    data: {
      organizationId: org.id,
      planId: growthPlan.id,
      status: SubscriptionStatus.ACTIVE,
      billingInterval: BillingInterval.MONTHLY,
      currentPeriodStart: periodStart,
      currentPeriodEnd: periodEnd,
    },
  });

  // Update organization plan so feature gates & usage limits reflect the seeded plan
  await prisma.organization.update({
    where: { id: org.id },
    data: { plan: growthPlan.name.toLowerCase() },
  });

  console.log("✅ Subscription seeded");

  // ── Warehouse ─────────────────────────────────────────────────────────────
  const warehouse = await prisma.warehouse.create({
    data: {
      organizationId: org.id,
      name: "Main Warehouse",
      address: "12 Industrial Avenue",
      city: "Port Harcourt",
      state: "Rivers State",
      country: "Nigeria",
      phone: "+2348012345678",
      email: "warehouse@acmebiz.com",
      valuationMethod: InventoryValuationMethod.AVERAGE_COST,
    },
  });

  console.log("✅ Warehouse seeded");

  // ── Categories ────────────────────────────────────────────────────────────
  const electronicsCategory = await prisma.category.create({
    data: {
      organizationId: org.id,
      name: "Electronics",
      description: "Electronic devices and accessories",
    },
  });

  const accessoriesCategory = await prisma.category.create({
    data: {
      organizationId: org.id,
      name: "Accessories",
      description: "Device accessories",
      parentId: electronicsCategory.id,
    },
  });

  const foodCategory = await prisma.category.create({
    data: {
      organizationId: org.id,
      name: "Food & Beverages",
      description: "Food and drink products",
    },
  });

  const officeCategory = await prisma.category.create({
    data: {
      organizationId: org.id,
      name: "Office Supplies",
      description: "Office stationery and supplies",
    },
  });

  console.log("✅ Categories seeded");

  // ── Suppliers ─────────────────────────────────────────────────────────────
  const techSupplier = await prisma.supplier.create({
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

  const foodSupplier = await prisma.supplier.create({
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
  const laptop = await prisma.product.create({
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

  const phone = await prisma.product.create({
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

  const usbCable = await prisma.product.create({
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

  const riceProduct = await prisma.product.create({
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

  const printer = await prisma.product.create({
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
  const laptopInventory = await prisma.inventory.create({
    data: {
      warehouseId: warehouse.id,
      productId: laptop.id,
      quantity: 25,
      lowStockAlert: 5,
      reorderPoint: 10,
    },
  });

  const phoneInventoryBlack = await prisma.inventory.create({
    data: {
      warehouseId: warehouse.id,
      productId: phone.id,
      variantId: phone.variants[0].id,
      quantity: 50,
      lowStockAlert: 10,
      reorderPoint: 20,
    },
  });

  const phoneInventoryWhite = await prisma.inventory.create({
    data: {
      warehouseId: warehouse.id,
      productId: phone.id,
      variantId: phone.variants[1].id,
      quantity: 30,
      lowStockAlert: 10,
      reorderPoint: 15,
    },
  });

  const cableInventory = await prisma.inventory.create({
    data: {
      warehouseId: warehouse.id,
      productId: usbCable.id,
      quantity: 200,
      lowStockAlert: 30,
      reorderPoint: 50,
    },
  });

  const riceInventory = await prisma.inventory.create({
    data: {
      warehouseId: warehouse.id,
      productId: riceProduct.id,
      quantity: 100,
      lowStockAlert: 20,
      reorderPoint: 30,
    },
  });

  const printerInventory = await prisma.inventory.create({
    data: {
      warehouseId: warehouse.id,
      productId: printer.id,
      quantity: 8,
      lowStockAlert: 3,
      reorderPoint: 5,
    },
  });

  // ── Inventory Movements (initial stock in) ────────────────────────────────
  await prisma.inventoryMovement.createMany({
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

  await prisma.purchaseOrder.create({
    data: {
      reference: "PO-SEED-001",
      organizationId: org.id,
      warehouseId: warehouse.id,
      supplierId: techSupplier.id,
      status: PurchaseOrderStatus.SENT,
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
  const registeredCustomer = await prisma.customer.create({
    data: {
      organizationId: org.id,
      type: CustomerType.REGISTERED,
      firstName: "Tunde",
      lastName: "Bakare",
      email: "tunde.bakare@gmail.com",
      phone: "+2348055551234",
      address: "24 Rumuola Road",
      city: "Port Harcourt",
      state: "Rivers State",
    },
  });

  const walkInCustomer = await prisma.customer.create({
    data: {
      organizationId: org.id,
      type: CustomerType.WALK_IN,
      firstName: "Walk-in",
      lastName: "Customer",
    },
  });

  console.log("✅ Customers seeded");

  // ── Sales ─────────────────────────────────────────────────────────────────

  // Sale 1 — Completed cash sale
  const sale1 = await prisma.sale.create({
    data: {
      reference: "SALE-SEED-001",
      organizationId: org.id,
      warehouseId: warehouse.id,
      customerId: registeredCustomer.id,
      createdById: memberUser.id,
      paymentMethod: PaymentMethod.CASH,
      paymentStatus: PaymentStatus.PAID,
      status: SaleStatus.COMPLETED,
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

  await prisma.saleInvoice.create({
    data: {
      number: "INV-0001",
      saleId: sale1.id,
      organizationId: org.id,
      status: InvoiceStatus.PAID,
      issueDate: new Date(),
    },
  });

  // Deduct inventory for sale 1
  await prisma.inventory.update({
    where: { id: laptopInventory.id },
    data: { quantity: { decrement: 1 } },
  });
  await prisma.inventory.update({
    where: { id: cableInventory.id },
    data: { quantity: { decrement: 2 } },
  });
  await prisma.inventoryMovement.createMany({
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
  const sale2 = await prisma.sale.create({
    data: {
      reference: "SALE-SEED-002",
      organizationId: org.id,
      warehouseId: warehouse.id,
      customerId: registeredCustomer.id,
      createdById: memberUser.id,
      paymentMethod: PaymentMethod.BANK_TRANSFER,
      paymentStatus: PaymentStatus.PARTIAL,
      status: SaleStatus.PENDING,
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

  await prisma.saleInvoice.create({
    data: {
      number: "INV-0002",
      saleId: sale2.id,
      organizationId: org.id,
      status: InvoiceStatus.ISSUED,
      issueDate: new Date(),
      dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.delivery.create({
    data: {
      saleId: sale2.id,
      customerId: registeredCustomer.id,
      status: DeliveryStatus.PROCESSING,
      deliveryAddress: "24 Rumuola Road",
      city: "Port Harcourt",
      state: "Rivers State",
      deliveryFee: 1500,
      assignedToId: memberUser.id,
      estimatedAt: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
    },
  });

  // Deduct inventory for sale 2
  await prisma.inventory.update({
    where: { id: phoneInventoryBlack.id },
    data: { quantity: { decrement: 1 } },
  });
  await prisma.inventoryMovement.create({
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
  const sale3 = await prisma.sale.create({
    data: {
      reference: "SALE-SEED-003",
      organizationId: org.id,
      warehouseId: warehouse.id,
      customerId: walkInCustomer.id,
      createdById: memberUser.id,
      paymentMethod: PaymentMethod.POS_TERMINAL,
      paymentStatus: PaymentStatus.PAID,
      status: SaleStatus.COMPLETED,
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

  await prisma.saleInvoice.create({
    data: {
      number: "INV-0003",
      saleId: sale3.id,
      organizationId: org.id,
      status: InvoiceStatus.PAID,
      issueDate: new Date(),
    },
  });

  await prisma.inventory.update({
    where: { id: riceInventory.id },
    data: { quantity: { decrement: 3 } },
  });
  await prisma.inventoryMovement.create({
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
  const stockTransfer = await prisma.stockTransfer.create({
    data: {
      fromWarehouseId: warehouse.id,
      toWarehouseId: warehouse.id, // For simplicity, transferring within same warehouse
      status: StockTransferStatus.SENT,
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
  const techCategory = await prisma.blogCategory.create({
    data: {
      name: "Technology",
      slug: "technology",
      description: "Latest tech news and updates",
      organizationId: org.id,
    },
  });

  const businessCategory = await prisma.blogCategory.create({
    data: {
      name: "Business",
      slug: "business",
      description: "Business insights and strategies",
      organizationId: org.id,
    },
  });

  const techTag = await prisma.blogTag.create({
    data: {
      name: "Software",
      slug: "software",
      organizationId: org.id,
    },
  });

  const businessTag = await prisma.blogTag.create({
    data: {
      name: "Entrepreneurship",
      slug: "entrepreneurship",
      organizationId: org.id,
    },
  });

  const blogPost = await prisma.blogPost.create({
    data: {
      title: "Getting Started with Inventory Management",
      slug: "getting-started-with-inventory-management",
      excerpt:
        "Learn how to effectively manage your inventory with our platform",
      content:
        "This is a comprehensive guide on inventory management best practices...",
      status: PostStatus.PUBLISHED,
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

  const techPost = await prisma.blogPost.create({
    data: {
      title: "The Future of E-commerce Technology",
      slug: "future-of-ecommerce-technology",
      excerpt: "Exploring emerging technologies in e-commerce",
      content: "E-commerce is evolving rapidly with new technologies...",
      status: PostStatus.PUBLISHED,
      publishedAt: new Date(Date.now() - 86400000), // Yesterday
      organizationId: org.id,
      authorId: adminUser.id,
      categoryId: techCategory.id,
      tags: {
        create: [{ tagId: techTag.id }],
      },
    },
  });

  await prisma.blogComment.create({
    data: {
      content: "Great article! Very helpful for our business.",
      status: CommentStatus.APPROVED,
      postId: blogPost.id,
      userId: memberUser.id,
    },
  });

  await prisma.newsletterSubscriber.create({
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
  await prisma.notification.createMany({
    data: [
      {
        type: NotificationType.SYSTEM_ALERT,
        title: "Welcome to Acme Business Platform",
        message:
          "Your account has been successfully created. Start by setting up your organization.",
        organizationId: org.id,
        userId: ownerUser.id,
        priority: NotificationPriority.MEDIUM,
        actionUrl: "/dashboard/org/setup",
        actionLabel: "Setup Organization",
      },
      {
        type: NotificationType.LOW_STOCK,
        title: "Low Stock Alert",
        message: "Laptop inventory is running low. Current stock: 5 units",
        data: JSON.stringify({
          productId: laptop.id,
          currentStock: 5,
          threshold: 10,
        }),
        organizationId: org.id,
        userId: adminUser.id,
        priority: NotificationPriority.HIGH,
        actionUrl: `/dashboard/inventory/${laptop.id}`,
        actionLabel: "View Inventory",
      },
      {
        type: NotificationType.SYSTEM_ALERT,
        title: "Monthly Report Due",
        message: "Your monthly sales report is due in 3 days",
        organizationId: org.id,
        userId: memberUser.id,
        priority: NotificationPriority.MEDIUM,
        expiresAt: new Date(Date.now() + 3 * 86400000), // 3 days from now
      },
      {
        type: NotificationType.SYSTEM_ALERT,
        title: "New Feature: Advanced Analytics",
        message: "We've launched advanced analytics dashboard. Check it out!",
        organizationId: org.id,
        userId: ownerUser.id,
        priority: NotificationPriority.LOW,
        isRead: true,
        readAt: new Date(),
      },
      {
        type: NotificationType.SYSTEM_ALERT,
        title: "New Message from Support",
        message: "We've received your inquiry and will respond within 24 hours",
        organizationId: org.id,
        userId: adminUser.id,
        priority: NotificationPriority.MEDIUM,
      },
    ],
  });

  console.log("✅ Notifications seeded");

  // ── Audit Logs ────────────────────────────────────────────────────────────
  await prisma.auditLog.createMany({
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
        userId: ownerUser.id,
        action: "CREATED",
        entity: "Notification",
        entityId: "notification-1",
      },
      // ── Additional diverse audit entries ────────────────────────────────
      {
        organizationId: org.id,
        userId: ownerUser.id,
        action: "LOGIN",
        entity: "User",
        entityId: ownerUser.id,
        ipAddress: "192.168.1.100",
        metadata: { status: "success" },
      },
      {
        organizationId: org.id,
        userId: adminUser.id,
        action: "LOGIN",
        entity: "User",
        entityId: adminUser.id,
        ipAddress: "192.168.1.101",
        metadata: { status: "success" },
      },
      {
        organizationId: org.id,
        userId: memberUser.id,
        action: "LOGIN",
        entity: "User",
        entityId: memberUser.id,
        ipAddress: "10.0.0.55",
        metadata: { status: "failed" },
      },
      {
        organizationId: org.id,
        userId: ownerUser.id,
        action: "UPDATED",
        entity: "Product",
        entityId: laptop.id,
        metadata: { field: "sellingPrice" },
      },
      {
        organizationId: org.id,
        userId: ownerUser.id,
        action: "DELETED",
        entity: "Product",
        entityId: usbCable.id,
        metadata: { reason: "discontinued" },
      },
      {
        organizationId: org.id,
        userId: adminUser.id,
        action: "PASSWORD_CHANGED",
        entity: "User",
        entityId: adminUser.id,
        ipAddress: "192.168.1.101",
      },
      {
        organizationId: org.id,
        userId: ownerUser.id,
        action: "INVITED",
        entity: "User",
        entityId: memberUser.id,
        metadata: { email: memberUser.email },
      },
      {
        organizationId: org.id,
        userId: ownerUser.id,
        action: "SUBSCRIPTION_CHANGED",
        entity: "Subscription",
        entityId: "sub-001",
        metadata: { from: "free", to: "growth" },
      },
      // ── Recent entries (today) for live metrics ────────────────────────
      {
        organizationId: org.id,
        userId: ownerUser.id,
        action: "LOGIN",
        entity: "User",
        entityId: ownerUser.id,
        ipAddress: "192.168.1.100",
        metadata: { status: "success" },
        createdAt: new Date(),
      },
      {
        organizationId: org.id,
        userId: adminUser.id,
        action: "UPDATED",
        entity: "Sale",
        entityId: sale1.id,
        metadata: { field: "status", to: "COMPLETED" },
        createdAt: new Date(),
      },
      {
        organizationId: org.id,
        userId: memberUser.id,
        action: "REMOVED",
        entity: "Product",
        entityId: riceProduct.id,
        metadata: { reason: "expired" },
        createdAt: new Date(),
      },
    ],
  });

  console.log("✅ Audit logs seeded");

  // ═══════════════════════════════════════════════════════════════════════════
  // ── ARCHILUXE — Hair Retail Tenant ──────────────────────────────────────
  // ═══════════════════════════════════════════════════════════════════════════

  const archiluxeOwner = await prisma.user.create({
    data: {
      firstName: "Funke",
      lastName: "Adebayo",
      email: "owner@archiluxe.com",
      hashedPassword,
      emailVerified: true,
    },
  });

  const archiluxeOrg = await prisma.organization.create({
    data: {
      name: "Archiluxe Hair Retail",
      slug: "archiluxe",
      description:
        "Premium hair attachments, braids, wigs, and hair care products",
      email: "hello@archiluxe.com",
      contact: "+2348023456789",
      location: "Lagos",
      country: "Nigeria",
      plan: "growth",
    },
  });

  await prisma.organizationMember.create({
    data: {
      organizationId: archiluxeOrg.id,
      userId: archiluxeOwner.id,
      role: Role.OWNER,
    },
  });

  // Archiluxe subscription (Growth plan)
  const archiluxePeriodStart = new Date();
  const archiluxePeriodEnd = new Date();
  archiluxePeriodEnd.setMonth(archiluxePeriodEnd.getMonth() + 1);

  await prisma.subscription.create({
    data: {
      organizationId: archiluxeOrg.id,
      planId: growthPlan.id,
      status: SubscriptionStatus.ACTIVE,
      billingInterval: BillingInterval.MONTHLY,
      currentPeriodStart: archiluxePeriodStart,
      currentPeriodEnd: archiluxePeriodEnd,
    },
  });

  // ── Archiluxe API Key ──────────────────────────────────────────────────
  const archiluxeApiKeyPlain =
    "archiluxe_live_" + crypto.randomBytes(24).toString("hex");
  const archiluxeApiKeyHash = crypto
    .createHash("sha256")
    .update(archiluxeApiKeyPlain)
    .digest("hex");

  await prisma.apiKey.create({
    data: {
      keyHash: archiluxeApiKeyHash,
      organizationId: archiluxeOrg.id,
      name: "Archiluxe Storefront",
    },
  });

  console.log(`🔑 Archiluxe API Key: ${archiluxeApiKeyPlain}`);

  // ── Archiluxe Warehouse ─────────────────────────────────────────────────
  const archiluxeWarehouse = await prisma.warehouse.create({
    data: {
      organizationId: archiluxeOrg.id,
      name: "Archiluxe Main Store",
      address: "12 Balogun Street",
      city: "Lagos Island",
      state: "Lagos",
      country: "Nigeria",
      phone: "+2348023456789",
      email: "store@archiluxe.com",
      valuationMethod: InventoryValuationMethod.FIFO,
    },
  });

  // ── Archiluxe Categories ────────────────────────────────────────────────
  const braidingHairCategory = await prisma.category.create({
    data: {
      organizationId: archiluxeOrg.id,
      name: "Braiding Hair",
      description: "Synthetic braiding hair and extensions",
    },
  });
  const crochetHairCategory = await prisma.category.create({
    data: {
      organizationId: archiluxeOrg.id,
      name: "Crochet Hair",
      description: "Pre-looped crochet braids and locs",
    },
  });
  const wigsWeavesCategory = await prisma.category.create({
    data: {
      organizationId: archiluxeOrg.id,
      name: "Wigs & Weaves",
      description: "Ready-to-wear wigs and weaves",
    },
  });
  const hairCareCategory = await prisma.category.create({
    data: {
      organizationId: archiluxeOrg.id,
      name: "Hair Care",
      description: "Shampoos, conditioners, treatments, and tools",
    },
  });

  // ── Archiluxe Suppliers ─────────────────────────────────────────────────
  const darlingSupplier = await prisma.supplier.create({
    data: {
      organizationId: archiluxeOrg.id,
      name: "Darling Hair",
      email: "orders@darlinghair.com",
      phone: "+2348011111111",
      address: "Ikeja, Lagos",
      city: "Lagos",
      state: "Lagos",
      contactName: "Mr. Adewale",
    },
  });
  const xpressionSupplier = await prisma.supplier.create({
    data: {
      organizationId: archiluxeOrg.id,
      name: "X-Pression Hair",
      email: "sales@xpressionhair.com",
      phone: "+2348022222222",
      address: "Trade Fair Complex",
      city: "Lagos",
      state: "Lagos",
      contactName: "Mrs. Okafor",
    },
  });
  const lushSupplier = await prisma.supplier.create({
    data: {
      organizationId: archiluxeOrg.id,
      name: "Lush Hair",
      email: "info@lushhair.com",
      phone: "+2348033333333",
      address: "Victoria Island",
      city: "Lagos",
      state: "Lagos",
      contactName: "Ms. Ebere",
    },
  });

  // ── Archiluxe Products ──────────────────────────────────────────────────
  const archiluxeProducts = await Promise.all([
    // Braiding Hair
    prisma.product.create({
      data: {
        organizationId: archiluxeOrg.id,
        name: "Darling Superstar Braid",
        description: "Pre-stretched braiding hair for a natural look",
        sku: "DS-PSB-001",
        barcode: "615800000001",
        unit: "pack",
        costPrice: 2500,
        sellingPrice: 5000,
        categoryId: braidingHairCategory.id,
        supplierId: darlingSupplier.id,
      },
    }),
    prisma.product.create({
      data: {
        organizationId: archiluxeOrg.id,
        name: "Darling Supersoft Braid",
        description: "Ultra-soft pre-stretched braiding hair",
        sku: "DS-PSB-002",
        barcode: "615800000002",
        unit: "pack",
        costPrice: 1800,
        sellingPrice: 3300,
        categoryId: braidingHairCategory.id,
        supplierId: darlingSupplier.id,
      },
    }),
    prisma.product.create({
      data: {
        organizationId: archiluxeOrg.id,
        name: "X-Pression Ultima Braid",
        description: "Premium quality braiding hair with natural texture",
        sku: "XP-ULT-001",
        barcode: "615800000003",
        unit: "pack",
        costPrice: 1800,
        sellingPrice: 3300,
        categoryId: braidingHairCategory.id,
        supplierId: xpressionSupplier.id,
      },
    }),
    prisma.product.create({
      data: {
        organizationId: archiluxeOrg.id,
        name: "X-Pression Kanekalon Braid",
        description: "Classic Kanekalon braiding hair",
        sku: "XP-KAN-001",
        barcode: "615800000004",
        unit: "pack",
        costPrice: 2200,
        sellingPrice: 4000,
        categoryId: braidingHairCategory.id,
        supplierId: xpressionSupplier.id,
      },
    }),
    // Crochet Hair
    prisma.product.create({
      data: {
        organizationId: archiluxeOrg.id,
        name: "X-Pression Curly Crochet",
        description: "Premium deep wave crochet hair",
        sku: "XP-CRC-001",
        barcode: "615800000005",
        unit: "pack",
        costPrice: 1600,
        sellingPrice: 3000,
        categoryId: crochetHairCategory.id,
        supplierId: xpressionSupplier.id,
      },
    }),
    prisma.product.create({
      data: {
        organizationId: archiluxeOrg.id,
        name: "Freedom Faux Locs",
        description: "Handcrafted faux locs for a natural look",
        sku: "FR-FLX-001",
        barcode: "615800000006",
        unit: "pack",
        costPrice: 4500,
        sellingPrice: 8000,
        categoryId: crochetHairCategory.id,
        supplierId: xpressionSupplier.id,
      },
    }),
    prisma.product.create({
      data: {
        organizationId: archiluxeOrg.id,
        name: "Deeny Buga Twist",
        description: "Trendy twist crochet hair",
        sku: "DN-BGT-001",
        barcode: "615800000007",
        unit: "pack",
        costPrice: 5000,
        sellingPrice: 9000,
        categoryId: crochetHairCategory.id,
        supplierId: xpressionSupplier.id,
      },
    }),
    // Wigs & Weaves
    prisma.product.create({
      data: {
        organizationId: archiluxeOrg.id,
        name: "Lush Deep Wave Frontal",
        description: "Luxurious deep wave frontal for a flawless finish",
        sku: "LH-DWF-001",
        barcode: "615800000008",
        unit: "piece",
        costPrice: 22000,
        sellingPrice: 45000,
        categoryId: wigsWeavesCategory.id,
        supplierId: lushSupplier.id,
      },
    }),
    prisma.product.create({
      data: {
        organizationId: archiluxeOrg.id,
        name: "Makaya Body Wave",
        description: "Premium body wave human hair weave",
        sku: "MK-BWV-001",
        barcode: "615800000009",
        unit: "bundle",
        costPrice: 9000,
        sellingPrice: 18000,
        categoryId: wigsWeavesCategory.id,
        supplierId: lushSupplier.id,
      },
    }),
    // Hair Care
    prisma.product.create({
      data: {
        organizationId: archiluxeOrg.id,
        name: "Hair Food Deep Treatment Mask",
        description: "Intensive moisture treatment for all hair types",
        sku: "HC-HFT-001",
        barcode: "615800000010",
        unit: "jar",
        costPrice: 1200,
        sellingPrice: 2500,
        categoryId: hairCareCategory.id,
        supplierId: darlingSupplier.id,
      },
    }),
  ]);

  // ── Archiluxe Inventory ─────────────────────────────────────────────────
  for (const product of archiluxeProducts) {
    await prisma.inventory.create({
      data: {
        warehouseId: archiluxeWarehouse.id,
        productId: product.id,
        quantity: Math.floor(Math.random() * 50) + 20,
        lowStockAlert: 10,
        reorderPoint: 15,
      },
    });
  }

  console.log("✅ Archiluxe tenant seeded");
  console.log(`   🔑 API Key: ${archiluxeApiKeyPlain}`);

  // ═══════════════════════════════════════════════════════════════════════════
  // ── ARCHITECH STORE — Electronics & Gadgets Retail Tenant ────────────────
  // ═══════════════════════════════════════════════════════════════════════════

  const architechOwner = await prisma.user.create({
    data: {
      firstName: "Tunde",
      lastName: "Balogun",
      email: "owner@architech.com",
      hashedPassword,
      emailVerified: true,
    },
  });

  const architechOrg = await prisma.organization.create({
    data: {
      name: "Architech Store",
      slug: "architech",
      description:
        "Premium electronics, gadgets, laptops, smartphones, and accessories",
      email: "hello@architech.store",
      contact: "+2348034567890",
      location: "Abuja",
      country: "Nigeria",
      plan: "growth",
    },
  });

  await prisma.organizationMember.create({
    data: {
      organizationId: architechOrg.id,
      userId: architechOwner.id,
      role: Role.OWNER,
    },
  });

  const architechPeriodStart = new Date();
  const architechPeriodEnd = new Date();
  architechPeriodEnd.setMonth(architechPeriodEnd.getMonth() + 1);

  await prisma.subscription.create({
    data: {
      organizationId: architechOrg.id,
      planId: growthPlan.id,
      status: SubscriptionStatus.ACTIVE,
      billingInterval: BillingInterval.MONTHLY,
      currentPeriodStart: architechPeriodStart,
      currentPeriodEnd: architechPeriodEnd,
    },
  });

  const architechApiKeyPlain =
    "architech_live_" + crypto.randomBytes(24).toString("hex");
  const architechApiKeyHash = crypto
    .createHash("sha256")
    .update(architechApiKeyPlain)
    .digest("hex");

  await prisma.apiKey.create({
    data: {
      keyHash: architechApiKeyHash,
      organizationId: architechOrg.id,
      name: "Architech Storefront",
    },
  });

  const architechWarehouse = await prisma.warehouse.create({
    data: {
      organizationId: architechOrg.id,
      name: "Architech Main Warehouse",
      address: "45 Garki District",
      city: "Abuja",
      state: "FCT",
      country: "Nigeria",
      phone: "+2348034567890",
      email: "warehouse@architech.store",
      valuationMethod: InventoryValuationMethod.FIFO,
    },
  });

  const laptopCategory = await prisma.category.create({
    data: {
      organizationId: architechOrg.id,
      name: "Laptops",
      description: "Professional and gaming laptops",
    },
  });
  const smartphoneCategory = await prisma.category.create({
    data: {
      organizationId: architechOrg.id,
      name: "Smartphones",
      description: "Flagship and mid-range smartphones",
    },
  });
  const watchCategory = await prisma.category.create({
    data: {
      organizationId: architechOrg.id,
      name: "Watches",
      description: "Smartwatches and wearables",
    },
  });
  const headsetCategory = await prisma.category.create({
    data: {
      organizationId: architechOrg.id,
      name: "Headsets",
      description: "Wireless headphones and earbuds",
    },
  });
  const apparelCategory = await prisma.category.create({
    data: {
      organizationId: architechOrg.id,
      name: "Apparel",
      description: "Branded t-shirts, hoodies, and accessories",
    },
  });
  const archAccessoriesCat = await prisma.category.create({
    data: {
      organizationId: architechOrg.id,
      name: "Accessories",
      description: "Mousepads, stickers, mugs, and desk gear",
    },
  });

  const appleSupplier = await prisma.supplier.create({
    data: {
      organizationId: architechOrg.id,
      name: "Apple Inc",
      email: "orders@apple.com",
      phone: "+2348044444444",
      address: "Lekki Phase 1",
      city: "Lagos",
      state: "Lagos",
      contactName: "Mr. Johnson",
    },
  });
  const samsungSupplier = await prisma.supplier.create({
    data: {
      organizationId: architechOrg.id,
      name: "Samsung Electronics",
      email: "sales@samsung.com",
      phone: "+2348055555555",
      address: "Banana Island",
      city: "Lagos",
      state: "Lagos",
      contactName: "Mrs. Kim",
    },
  });
  const googleSupplier = await prisma.supplier.create({
    data: {
      organizationId: architechOrg.id,
      name: "Google Store",
      email: "biz@google.com",
      phone: "+2348066666666",
      address: "Maitama",
      city: "Abuja",
      state: "FCT",
      contactName: "Mr. Ahmed",
    },
  });

  const architechProducts = await Promise.all([
    // Laptops
    prisma.product.create({
      data: {
        organizationId: architechOrg.id,
        name: "MacBook Pro 16 M3 Max",
        description:
          "Apple M3 Max chip, 16-core CPU, 40-core GPU, 48GB RAM, 1TB SSD, Liquid Retina XDR display",
        sku: "MBP-16-M3M-001",
        barcode: "615800100001",
        unit: "piece",
        costPrice: 2200000,
        sellingPrice: 3500000,
        categoryId: laptopCategory.id,
        supplierId: appleSupplier.id,
      },
    }),
    prisma.product.create({
      data: {
        organizationId: architechOrg.id,
        name: "Dell XPS 15 OLED",
        description:
          "13th Gen Intel i9, 32GB RAM, 1TB SSD, 15.6-inch OLED, NVIDIA RTX 4060",
        sku: "DELL-XPS15-001",
        barcode: "615800100002",
        unit: "piece",
        costPrice: 1200000,
        sellingPrice: 1800000,
        categoryId: laptopCategory.id,
        supplierId: appleSupplier.id,
      },
    }),
    prisma.product.create({
      data: {
        organizationId: architechOrg.id,
        name: "Lenovo ThinkPad X1 Carbon",
        description:
          "Intel i7 14th Gen, 16GB RAM, 512GB SSD, 14-inch 2.8K OLED, military-grade durability",
        sku: "LNV-X1C-001",
        barcode: "615800100003",
        unit: "piece",
        costPrice: 950000,
        sellingPrice: 1500000,
        categoryId: laptopCategory.id,
        supplierId: googleSupplier.id,
      },
    }),
    // Smartphones
    prisma.product.create({
      data: {
        organizationId: architechOrg.id,
        name: "iPhone 16 Pro Max",
        description:
          "A18 Pro chip, 256GB, 48MP camera, USB-C, Titanium design, ProMotion 120Hz",
        sku: "IP16PM-256-001",
        barcode: "615800100004",
        unit: "piece",
        costPrice: 1100000,
        sellingPrice: 1800000,
        categoryId: smartphoneCategory.id,
        supplierId: appleSupplier.id,
        variants: {
          create: [
            {
              name: "256GB - Black Titanium",
              sku: "IP16PM-256-BLK",
              costPrice: 1100000,
              sellingPrice: 1800000,
              attributes: { color: "Black Titanium", storage: "256GB" },
            },
            {
              name: "512GB - Natural Titanium",
              sku: "IP16PM-512-NAT",
              costPrice: 1300000,
              sellingPrice: 2100000,
              attributes: { color: "Natural Titanium", storage: "512GB" },
            },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        organizationId: architechOrg.id,
        name: "Samsung Galaxy S24 Ultra",
        description:
          "Snapdragon 8 Gen 3, 256GB, 200MP camera, 6.8-inch Dynamic AMOLED, S Pen, Titanium frame",
        sku: "SGS24U-256-001",
        barcode: "615800100005",
        unit: "piece",
        costPrice: 950000,
        sellingPrice: 1550000,
        categoryId: smartphoneCategory.id,
        supplierId: samsungSupplier.id,
        variants: {
          create: [
            {
              name: "256GB - Titanium Gray",
              sku: "SGS24U-256-GRY",
              costPrice: 950000,
              sellingPrice: 1550000,
              attributes: { color: "Titanium Gray", storage: "256GB" },
            },
            {
              name: "512GB - Titanium Violet",
              sku: "SGS24U-512-VLT",
              costPrice: 1150000,
              sellingPrice: 1850000,
              attributes: { color: "Titanium Violet", storage: "512GB" },
            },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        organizationId: architechOrg.id,
        name: "Google Pixel 9 Pro",
        description:
          "Tensor G4, 128GB, 50MP camera, 6.7-inch LTPO OLED, 7 years of OS updates",
        sku: "GP9P-128-001",
        barcode: "615800100006",
        unit: "piece",
        costPrice: 600000,
        sellingPrice: 950000,
        categoryId: smartphoneCategory.id,
        supplierId: googleSupplier.id,
      },
    }),
    // Watches
    prisma.product.create({
      data: {
        organizationId: architechOrg.id,
        name: "Apple Watch Ultra 2",
        description:
          "49mm titanium case, GPS + Cellular, 36hr battery, Depth gauge, Precision dual-frequency GPS",
        sku: "AWU2-49-001",
        barcode: "615800100007",
        unit: "piece",
        costPrice: 480000,
        sellingPrice: 750000,
        categoryId: watchCategory.id,
        supplierId: appleSupplier.id,
        variants: {
          create: [
            {
              name: "Alpine Loop - Olive",
              sku: "AWU2-ALP-OLV",
              costPrice: 480000,
              sellingPrice: 750000,
              attributes: { band: "Alpine Loop", color: "Olive" },
            },
            {
              name: "Ocean Band - Blue",
              sku: "AWU2-OCN-BLU",
              costPrice: 500000,
              sellingPrice: 780000,
              attributes: { band: "Ocean Band", color: "Blue" },
            },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        organizationId: architechOrg.id,
        name: "Samsung Galaxy Watch 6 Classic",
        description:
          "47mm, Super AMOLED, BioActive Sensor, Wear OS, sleep coaching, rotating bezel",
        sku: "SGW6C-47-001",
        barcode: "615800100008",
        unit: "piece",
        costPrice: 220000,
        sellingPrice: 380000,
        categoryId: watchCategory.id,
        supplierId: samsungSupplier.id,
      },
    }),
    // Headsets
    prisma.product.create({
      data: {
        organizationId: architechOrg.id,
        name: "Apple AirPods Max",
        description:
          "Active Noise Cancellation, Spatial Audio, 20hr battery, Aluminum ear cups, knit mesh canopy",
        sku: "APM-SLV-001",
        barcode: "615800100009",
        unit: "piece",
        costPrice: 350000,
        sellingPrice: 550000,
        categoryId: headsetCategory.id,
        supplierId: appleSupplier.id,
        variants: {
          create: [
            {
              name: "Silver",
              sku: "APM-SLV",
              costPrice: 350000,
              sellingPrice: 550000,
              attributes: { color: "Silver" },
            },
            {
              name: "Space Gray",
              sku: "APM-SGY",
              costPrice: 350000,
              sellingPrice: 550000,
              attributes: { color: "Space Gray" },
            },
            {
              name: "Midnight",
              sku: "APM-MID",
              costPrice: 350000,
              sellingPrice: 550000,
              attributes: { color: "Midnight" },
            },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        organizationId: architechOrg.id,
        name: "Sony WH-1000XM5",
        description:
          "Industry-leading ANC, 30hr battery, Hi-Res Audio, multipoint connection, lightweight at 250g",
        sku: "SN-WH1K-001",
        barcode: "615800100010",
        unit: "piece",
        costPrice: 220000,
        sellingPrice: 350000,
        categoryId: headsetCategory.id,
        supplierId: samsungSupplier.id,
      },
    }),
    prisma.product.create({
      data: {
        organizationId: architechOrg.id,
        name: "Samsung Galaxy Buds 3 Pro",
        description:
          "Dual-driver design, Adaptive ANC, 360 Audio, IP57 water resistance, 30hr total battery",
        sku: "SGB3P-001",
        barcode: "615800100011",
        unit: "piece",
        costPrice: 100000,
        sellingPrice: 180000,
        categoryId: headsetCategory.id,
        supplierId: samsungSupplier.id,
      },
    }),
    // Apparel
    prisma.product.create({
      data: {
        organizationId: architechOrg.id,
        name: "Architech Logo Tee",
        description:
          "100% premium cotton, heavyweight 220gsm, embroidered logo, unisex fit",
        sku: "ATC-TEE-001",
        barcode: "615800100012",
        unit: "piece",
        costPrice: 8000,
        sellingPrice: 15000,
        categoryId: apparelCategory.id,
        supplierId: googleSupplier.id,
        variants: {
          create: [
            {
              name: "Black - S",
              sku: "ATC-TEE-BLK-S",
              costPrice: 8000,
              sellingPrice: 15000,
              attributes: { size: "S", color: "Black" },
            },
            {
              name: "Black - M",
              sku: "ATC-TEE-BLK-M",
              costPrice: 8000,
              sellingPrice: 15000,
              attributes: { size: "M", color: "Black" },
            },
            {
              name: "Black - L",
              sku: "ATC-TEE-BLK-L",
              costPrice: 8000,
              sellingPrice: 15000,
              attributes: { size: "L", color: "Black" },
            },
            {
              name: "White - M",
              sku: "ATC-TEE-WHT-M",
              costPrice: 8000,
              sellingPrice: 15000,
              attributes: { size: "M", color: "White" },
            },
            {
              name: "White - L",
              sku: "ATC-TEE-WHT-L",
              costPrice: 8000,
              sellingPrice: 15000,
              attributes: { size: "L", color: "White" },
            },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        organizationId: architechOrg.id,
        name: "Architech Tech Hoodie",
        description:
          "French terry 380gsm, oversized fit, embroidered branding, kangaroo pocket, ribbed cuffs",
        sku: "ATC-HDY-001",
        barcode: "615800100013",
        unit: "piece",
        costPrice: 18000,
        sellingPrice: 32000,
        categoryId: apparelCategory.id,
        supplierId: googleSupplier.id,
        variants: {
          create: [
            {
              name: "Charcoal - M",
              sku: "ATC-HDY-CHR-M",
              costPrice: 18000,
              sellingPrice: 32000,
              attributes: { size: "M", color: "Charcoal" },
            },
            {
              name: "Charcoal - L",
              sku: "ATC-HDY-CHR-L",
              costPrice: 18000,
              sellingPrice: 32000,
              attributes: { size: "L", color: "Charcoal" },
            },
            {
              name: "Navy - M",
              sku: "ATC-HDY-NAV-M",
              costPrice: 18000,
              sellingPrice: 32000,
              attributes: { size: "M", color: "Navy" },
            },
            {
              name: "Navy - XL",
              sku: "ATC-HDY-NAV-XL",
              costPrice: 19000,
              sellingPrice: 34000,
              attributes: { size: "XL", color: "Navy" },
            },
          ],
        },
      },
    }),
    // Accessories
    prisma.product.create({
      data: {
        organizationId: architechOrg.id,
        name: "Architech Desk Mat",
        description:
          "900x400mm premium felt desk mat, anti-slip cork base, water-resistant, cable management slot",
        sku: "ATC-DSK-001",
        barcode: "615800100014",
        unit: "piece",
        costPrice: 12000,
        sellingPrice: 22000,
        categoryId: archAccessoriesCat.id,
        supplierId: googleSupplier.id,
        variants: {
          create: [
            {
              name: "Black",
              sku: "ATC-DSK-BLK",
              costPrice: 12000,
              sellingPrice: 22000,
              attributes: { color: "Black" },
            },
            {
              name: "Charcoal",
              sku: "ATC-DSK-CHR",
              costPrice: 12000,
              sellingPrice: 22000,
              attributes: { color: "Charcoal" },
            },
          ],
        },
      },
    }),
    prisma.product.create({
      data: {
        organizationId: architechOrg.id,
        name: "Architech Sticker Pack",
        description:
          "10 premium vinyl stickers, weatherproof, matte finish, laptop-friendly, unique designs",
        sku: "ATC-STK-001",
        barcode: "615800100015",
        unit: "pack",
        costPrice: 2500,
        sellingPrice: 5000,
        categoryId: archAccessoriesCat.id,
        supplierId: googleSupplier.id,
      },
    }),
    prisma.product.create({
      data: {
        organizationId: architechOrg.id,
        name: "Architech Ceramic Mug",
        description:
          "380ml matte black ceramic mug, gold foil Architech logo, microwave & dishwasher safe",
        sku: "ATC-MUG-001",
        barcode: "615800100016",
        unit: "piece",
        costPrice: 4500,
        sellingPrice: 8500,
        categoryId: archAccessoriesCat.id,
        supplierId: googleSupplier.id,
      },
    }),
  ]);

  for (const product of architechProducts) {
    await prisma.inventory.create({
      data: {
        warehouseId: architechWarehouse.id,
        productId: product.id,
        quantity: Math.floor(Math.random() * 30) + 10,
        lowStockAlert: 5,
        reorderPoint: 8,
      },
    });
  }

  console.log("✅ Architech Store tenant seeded");
  console.log(`   🔑 API Key: ${architechApiKeyPlain}`);

  // ═══════════════════════════════════════════════════════════════════════════
  // ── HOPE INITIATIVE — NGO / Non-Profit Tenant ────────────────────────────
  // ═══════════════════════════════════════════════════════════════════════════

  const hopeOwner = await prisma.user.create({
    data: {
      firstName: "Grace",
      lastName: "Okonkwo",
      email: "owner@hopeinitiative.org",
      hashedPassword,
      emailVerified: true,
    },
  });

  const hopeOrg = await prisma.organization.create({
    data: {
      name: "Hope Initiative Foundation",
      slug: "hope-initiative",
      description:
        "Empowering communities through youth development, humanitarian aid, family welfare, and sustainable development programs across Nigeria.",
      email: "info@hopeinitiative.org",
      contact: "+2348098765432",
      location: "Abuja",
      country: "Nigeria",
      plan: "enterprise",
      industry: "ngo",
    },
  });

  await prisma.organizationMember.create({
    data: {
      organizationId: hopeOrg.id,
      userId: hopeOwner.id,
      role: Role.OWNER,
    },
  });

  const hopePeriodStart = new Date();
  const hopePeriodEnd = new Date();
  hopePeriodEnd.setMonth(hopePeriodEnd.getMonth() + 1);
  await prisma.subscription.create({
    data: {
      organizationId: hopeOrg.id,
      planId: enterprisePlan.id,
      status: SubscriptionStatus.ACTIVE,
      billingInterval: BillingInterval.MONTHLY,
      currentPeriodStart: hopePeriodStart,
      currentPeriodEnd: hopePeriodEnd,
    },
  });

  // Update org plan to match subscription (enterprise)
  await prisma.organization.update({
    where: { id: hopeOrg.id },
    data: { plan: enterprisePlan.name.toLowerCase() },
  });

  const hopeApiKeyPlain = "hope_live_" + crypto.randomBytes(24).toString("hex");
  const hopeApiKeyHash = crypto
    .createHash("sha256")
    .update(hopeApiKeyPlain)
    .digest("hex");
  await prisma.apiKey.create({
    data: {
      keyHash: hopeApiKeyHash,
      organizationId: hopeOrg.id,
      name: "Hope Initiative Website",
    },
  });

  // ── NGO Content — Programs, Events, Stories, Leadership, Partners ─────
  const ngoContentItems = [
    {
      type: "programs",
      slug: "youth-development",
      title: "Youth Development Program",
      isFeatured: true,
      sortOrder: 1,
      data: {
        description:
          "Empowering the next generation through education, awareness, and leadership development.",
        fullDescription:
          "Our Youth Development Program is designed to address the unique challenges facing young people in Nigeria today.",
        impact: "2,500+ youth reached across 15 communities",
        duration: "Year-round program",
        eligibility: "Ages 12-25 years",
        category: "youth",
        icon: "Users",
        image:
          "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=1200",
        initiatives: [
          {
            name: "Youth Sensitization",
            description: "Educational programs raising awareness",
            achievements: "45 schools visited",
          },
          {
            name: "Drug Abuse Awareness",
            description: "Campaigns educating about substance abuse",
            achievements: "3,000+ students educated",
          },
          {
            name: "Anti-Cultism Campaigns",
            description: "Programs discouraging cult involvement",
            achievements: "30+ communities engaged",
          },
          {
            name: "Leadership Development",
            description: "Training programs building leadership skills",
            achievements: "500 young leaders trained",
          },
        ],
      },
    },
    {
      type: "programs",
      slug: "humanitarian-services",
      title: "Humanitarian Services",
      isFeatured: true,
      sortOrder: 2,
      data: {
        description:
          "Providing essential support and care to vulnerable individuals and families.",
        fullDescription:
          "Our Humanitarian Services program addresses immediate needs while building pathways to long-term stability.",
        impact: "8,750+ meals distributed, 1,200+ individuals served",
        duration: "Ongoing",
        eligibility: "Vulnerable individuals and families",
        category: "humanitarian",
        icon: "Heart",
        image:
          "https://images.unsplash.com/photo-1593113598332-cd288d649433?w=1200",
        initiatives: [
          {
            name: "Food Distribution",
            description: "Regular distribution of nutritious meals",
            achievements: "8,750+ meals distributed",
          },
          {
            name: "Clothing Support",
            description: "Providing clean clothing to orphans",
            achievements: "1,200+ individuals served",
          },
          {
            name: "Orphan Support Programs",
            description: "Comprehensive care for orphaned children",
            achievements: "250+ orphans supported",
          },
          {
            name: "Motherless Baby Care",
            description: "Specialized care for infants",
            achievements: "50+ babies cared for",
          },
        ],
      },
    },
    {
      type: "events",
      slug: "annual-outreach-2026",
      title: "Annual Community Outreach 2026",
      isFeatured: true,
      sortOrder: 1,
      data: {
        description:
          "Join us for our biggest community outreach event of the year.",
        content:
          "Our Annual Community Outreach is the highlight of our calendar year.",
        date: "2026-07-15",
        endDate: "2026-07-15",
        location: "Abuja, Nigeria",
        category: "outreach",
        type: "event",
        image:
          "https://images.unsplash.com/photo-1593113598332-cd288d649433?w=800",
        author: "Grace Okonkwo",
        readTime: "3 min read",
        status: "upcoming",
        registrationLink: "/volunteer",
        contactEmail: "events@hopeinitiative.org",
      },
    },
    {
      type: "events",
      slug: "youth-summit-2026",
      title: "Annual Youth Summit 2026",
      isFeatured: true,
      sortOrder: 2,
      data: {
        description:
          "The biggest youth empowerment event of the year in Abuja.",
        content:
          "Date: July 15-16, 2026 | Location: International Conference Centre, Abuja",
        date: "2026-07-15",
        endDate: "2026-07-16",
        location: "International Conference Centre, Abuja",
        category: "conference",
        type: "event",
        image:
          "https://images.unsplash.com/photo-1524178232363-1fb2b075b655?w=800",
        author: "Grace Okonkwo",
        status: "upcoming",
        registrationLink: "/volunteer",
      },
    },
    {
      type: "stories",
      slug: "blessing-okoro",
      title: "Blessing Okoro",
      isFeatured: true,
      sortOrder: 1,
      data: {
        name: "Blessing Okoro",
        author: "Sarah Johnson",
        age: 16,
        location: "Abuja, Nigeria",
        story:
          "After losing both parents at age 12, I thought my dreams were over...",
        quote:
          "They gave me more than food and shelter - they gave me back my future.",
        excerpt:
          "The scholarship program gave me the confidence to pursue my dreams.",
        image:
          "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=400",
        fullImage:
          "https://images.unsplash.com/photo-1519699047748-de8e457a634e?w=1200",
        date: "2026-03-15",
        category: "Education",
      },
    },
    {
      type: "stories",
      slug: "emmanuel-adebayo",
      title: "Emmanuel Adebayo",
      isFeatured: true,
      sortOrder: 2,
      data: {
        name: "Emmanuel Adebayo",
        author: "Emmanuel Adebayo",
        age: 19,
        location: "Lagos, Nigeria",
        story: "I was caught in the cycle of drug abuse with no way out...",
        quote: "From addiction to mentoring - transformation is possible.",
        excerpt: "The youth sensitization program changed everything.",
        image:
          "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=400",
        fullImage:
          "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=1200",
        date: "2026-03-10",
        category: "Youth Development",
      },
    },
    {
      type: "leadership",
      slug: "executive-director",
      title: "Sir Evang. Barisere Chamberline Friday",
      isFeatured: true,
      sortOrder: 1,
      data: {
        name: "Sir Evang. Barisere Chamberline Friday",
        position: "Executive Director & Founder",
        bio: "Sir Evang. Barisere Chamberline Friday is the Founder and Chairman of Hope for the Hopeless, Orphans and Entrepreneurial Initiatives. He is a Nigerian humanitarian and social development advocate from Rivers State, Nigeria.",
        image: "/images/team/sir-chimberlin.png",
        boardMembers: [
          {
            name: "Chief Olu Adewale",
            title: "Board Chairman",
            bio: "Renowned business leader and philanthropist.",
          },
          {
            name: "Prof. Ngozi Okonkwo",
            title: "Board Member - Education",
            bio: "Professor of Education at University of Lagos.",
          },
          {
            name: "Alhaji Usman Ibrahim",
            title: "Board Member - Finance",
            bio: "Former Director at Central Bank of Nigeria.",
          },
        ],
      },
    },
    {
      type: "mission",
      slug: "mission-vision",
      title: "Our Mission & Vision",
      isFeatured: true,
      sortOrder: 1,
      data: {
        mission: {
          title: "Our Mission",
          description:
            "To restore hope, dignity, and opportunity to vulnerable individuals and communities through humanitarian support, youth empowerment, counseling services, and strategic partnerships that advance sustainable social impact.",
        },
        vision: {
          title: "Our Vision",
          description:
            "To become a leading humanitarian organization that transforms lives, empowers communities, and contributes meaningfully to sustainable development across Nigeria and beyond.",
        },
        coreObjectives: [
          {
            title: "Youth Empowerment",
            description:
              "Equip young people with skills and opportunities for productive futures.",
            icon: "Users",
          },
          {
            title: "Humanitarian Relief",
            description:
              "Provide immediate and long-term support to vulnerable individuals.",
            icon: "Heart",
          },
          {
            title: "Sustainable Development",
            description:
              "Create lasting solutions through community-driven initiatives.",
            icon: "Globe",
          },
        ],
      },
    },
    {
      type: "partners",
      slug: "our-partners",
      title: "Our Partners",
      isFeatured: true,
      sortOrder: 1,
      data: {
        corporate: [
          {
            name: "First Bank PLC",
            description: "Supporting food distribution programs",
            type: "Corporate Partner",
            featured: true,
          },
          {
            name: "MTN Foundation",
            description: "Funding youth empowerment initiatives",
            type: "Corporate Partner",
            featured: true,
          },
          {
            name: "Dangote Foundation",
            description: "Supporting community development",
            type: "Corporate Partner",
            featured: true,
          },
        ],
        international: [
          {
            name: "UNICEF Nigeria",
            description: "Collaborating on child welfare",
            type: "International Partner",
            featured: true,
          },
          {
            name: "World Food Programme",
            description: "Supporting food security",
            type: "International Partner",
            featured: true,
          },
        ],
        local: [
          {
            name: "Red Cross Nigeria",
            description: "Emergency response collaboration",
            type: "Local Partner",
            featured: true,
          },
          {
            name: "Youth Alive Nigeria",
            description: "Youth development programs",
            type: "Local Partner",
            featured: true,
          },
        ],
      },
    },
  ];

  for (const item of ngoContentItems) {
    await prisma.ngoContent.create({
      data: {
        organizationId: hopeOrg.id,
        type: item.type,
        slug: item.slug,
        title: item.title,
        data: item.data,
        isFeatured: item.isFeatured,
        sortOrder: item.sortOrder,
      },
    });
  }

  console.log("✅ Hope Initiative tenant seeded");
  console.log(`   🔑 API Key: ${hopeApiKeyPlain}`);

  // ═══════════════════════════════════════════════════════════════════════════
  // ── GOKANA WINE — Premium Wine & Spirits Delivery ───────────────────────
  // ═══════════════════════════════════════════════════════════════════════════

  const gokanaOwner = await prisma.user.create({
    data: {
      firstName: "Chidi",
      lastName: "Okonkwo",
      email: "owner@gokanawine.com",
      hashedPassword,
      emailVerified: true,
    },
  });

  const gokanaOrg = await prisma.organization.create({
    data: {
      name: "Gokana Wine & Spirits",
      slug: "gokana-wine",
      description:
        "Premium wine and spirits delivery — red wines, white wines, champagne, spirits, and more delivered to your doorstep.",
      email: "hello@gokanawine.com",
      contact: "+2349012345678",
      location: "Port Harcourt",
      country: "Nigeria",
      plan: "growth",
      industry: "beverage",
    },
  });

  await prisma.organizationMember.create({
    data: {
      organizationId: gokanaOrg.id,
      userId: gokanaOwner.id,
      role: Role.OWNER,
    },
  });

  const gokanaPeriodStart = new Date();
  const gokanaPeriodEnd = new Date();
  gokanaPeriodEnd.setMonth(gokanaPeriodEnd.getMonth() + 1);

  await prisma.subscription.create({
    data: {
      organizationId: gokanaOrg.id,
      planId: growthPlan.id,
      status: SubscriptionStatus.ACTIVE,
      billingInterval: BillingInterval.MONTHLY,
      currentPeriodStart: gokanaPeriodStart,
      currentPeriodEnd: gokanaPeriodEnd,
    },
  });

  const gokanaApiKeyPlain =
    "gokana_live_" + crypto.randomBytes(24).toString("hex");
  const gokanaApiKeyHash = crypto
    .createHash("sha256")
    .update(gokanaApiKeyPlain)
    .digest("hex");

  await prisma.apiKey.create({
    data: {
      keyHash: gokanaApiKeyHash,
      organizationId: gokanaOrg.id,
      name: "Gokana Wine Storefront",
    },
  });

  console.log(`🔑 Gokana Wine API Key: ${gokanaApiKeyPlain}`);

  const gokanaWarehouse = await prisma.warehouse.create({
    data: {
      organizationId: gokanaOrg.id,
      name: "Gokana Main Cellar",
      address: "25 Aba Road",
      city: "Port Harcourt",
      state: "Rivers",
      country: "Nigeria",
      phone: "+2349012345678",
      email: "cellar@gokanawine.com",
      valuationMethod: InventoryValuationMethod.FIFO,
    },
  });

  // ── Gokana Categories ───────────────────────────────────────────────────
  const redWineCategory = await prisma.category.create({
    data: {
      organizationId: gokanaOrg.id,
      name: "Red Wines",
      description: "Bold red wines from around the world",
    },
  });

  const whiteWineCategory = await prisma.category.create({
    data: {
      organizationId: gokanaOrg.id,
      name: "White Wines",
      description: "Crisp and refreshing white wines",
    },
  });

  const roseWineCategory = await prisma.category.create({
    data: {
      organizationId: gokanaOrg.id,
      name: "Rosé Wines",
      description: "Elegant rosé wines for every occasion",
    },
  });

  const champagneCategory = await prisma.category.create({
    data: {
      organizationId: gokanaOrg.id,
      name: "Champagne & Sparkling",
      description: "Premium champagne and sparkling wines",
    },
  });

  const spiritsCategory = await prisma.category.create({
    data: {
      organizationId: gokanaOrg.id,
      name: "Spirits & Liquors",
      description: "Whisky, vodka, gin, rum, and more",
    },
  });

  const liqueurCategory = await prisma.category.create({
    data: {
      organizationId: gokanaOrg.id,
      name: "Liqueurs & Digestifs",
      description: "Sweet liqueurs and after-dinner drinks",
    },
  });

  // ── Gokana Supplier ─────────────────────────────────────────────────────
  const globalWinesSupplier = await prisma.supplier.create({
    data: {
      organizationId: gokanaOrg.id,
      name: "Global Wines Distribution Ltd",
      email: "sales@globalwines.ng",
      phone: "+2349087654321",
      address: "33 Marina Road",
      city: "Lagos",
      state: "Lagos",
      contactName: "Emeka Nwosu",
      notes: "Primary wine and spirits distributor",
    },
  });

  // ── Gokana Products ─────────────────────────────────────────────────────
  const gokanaProducts = await Promise.all([
    prisma.product.create({
      data: {
        organizationId: gokanaOrg.id,
        name: "Cabernet Sauvignon Reserve 2019",
        description:
          "Full-bodied red wine with rich dark fruit flavors, hints of oak, and a smooth velvety finish. Perfect with red meats.",
        sku: "GOK-RED-001",
        barcode: "GOKANA10001",
        unit: "bottle",
        costPrice: 8500,
        sellingPrice: 15000,
        categoryId: redWineCategory.id,
        supplierId: globalWinesSupplier.id,
      },
    }),
    prisma.product.create({
      data: {
        organizationId: gokanaOrg.id,
        name: "Merlot Classic 2020",
        description:
          "Smooth and approachable merlot with notes of plum, cherry, and subtle spice. Great for casual dining.",
        sku: "GOK-RED-002",
        barcode: "GOKANA10002",
        unit: "bottle",
        costPrice: 6500,
        sellingPrice: 12000,
        categoryId: redWineCategory.id,
        supplierId: globalWinesSupplier.id,
      },
    }),
    prisma.product.create({
      data: {
        organizationId: gokanaOrg.id,
        name: "Chardonnay Premier Cru 2021",
        description:
          "Elegant white wine with buttery texture, notes of green apple, citrus, and a touch of vanilla from oak aging.",
        sku: "GOK-WHT-001",
        barcode: "GOKANA10003",
        unit: "bottle",
        costPrice: 7500,
        sellingPrice: 14000,
        categoryId: whiteWineCategory.id,
        supplierId: globalWinesSupplier.id,
      },
    }),
    prisma.product.create({
      data: {
        organizationId: gokanaOrg.id,
        name: "Sauvignon Blanc Fresh 2022",
        description:
          "Zesty and refreshing white with tropical fruit aromas, crisp acidity, and a clean mineral finish.",
        sku: "GOK-WHT-002",
        barcode: "GOKANA10004",
        unit: "bottle",
        costPrice: 5500,
        sellingPrice: 10000,
        categoryId: whiteWineCategory.id,
        supplierId: globalWinesSupplier.id,
      },
    }),
    prisma.product.create({
      data: {
        organizationId: gokanaOrg.id,
        name: "Provence Rosé 2022",
        description:
          "Delicate French-style rosé with strawberry and peach notes, perfectly balanced for warm afternoons.",
        sku: "GOK-ROS-001",
        barcode: "GOKANA10005",
        unit: "bottle",
        costPrice: 6000,
        sellingPrice: 11000,
        categoryId: roseWineCategory.id,
        supplierId: globalWinesSupplier.id,
      },
    }),
    prisma.product.create({
      data: {
        organizationId: gokanaOrg.id,
        name: "Moët & Chandon Impérial Brut",
        description:
          "The iconic champagne — vibrant, expressive, and elegant with notes of pear, citrus, and brioche. Perfect for celebrations.",
        sku: "GOK-CHM-001",
        barcode: "GOKANA10006",
        unit: "bottle",
        costPrice: 45000,
        sellingPrice: 65000,
        categoryId: champagneCategory.id,
        supplierId: globalWinesSupplier.id,
      },
    }),
    prisma.product.create({
      data: {
        organizationId: gokanaOrg.id,
        name: "Veuve Clicquot Yellow Label",
        description:
          "Distinguished champagne with a perfect balance of strength and finesse. Pinot Noir dominance gives structure and elegance.",
        sku: "GOK-CHM-002",
        barcode: "GOKANA10007",
        unit: "bottle",
        costPrice: 38000,
        sellingPrice: 55000,
        categoryId: champagneCategory.id,
        supplierId: globalWinesSupplier.id,
      },
    }),
    prisma.product.create({
      data: {
        organizationId: gokanaOrg.id,
        name: "Johnnie Walker Black Label 12 Year",
        description:
          "Smooth and complex blended Scotch whisky with layers of sweet fruit, vanilla, and a signature smoky finish.",
        sku: "GOK-SPR-001",
        barcode: "GOKANA10008",
        unit: "bottle",
        costPrice: 25000,
        sellingPrice: 38000,
        categoryId: spiritsCategory.id,
        supplierId: globalWinesSupplier.id,
      },
    }),
    prisma.product.create({
      data: {
        organizationId: gokanaOrg.id,
        name: "Hennessy VS Cognac",
        description:
          "Rich and powerful cognac with toasted oak, vanilla, and fruit notes. A true classic for any connoisseur.",
        sku: "GOK-SPR-002",
        barcode: "GOKANA10009",
        unit: "bottle",
        costPrice: 32000,
        sellingPrice: 48000,
        categoryId: spiritsCategory.id,
        supplierId: globalWinesSupplier.id,
      },
    }),
    prisma.product.create({
      data: {
        organizationId: gokanaOrg.id,
        name: "Bombay Sapphire Gin",
        description:
          "Premium London Dry Gin infused with 10 hand-selected botanicals. Crisp, aromatic, and perfect for cocktails.",
        sku: "GOK-SPR-003",
        barcode: "GOKANA10010",
        unit: "bottle",
        costPrice: 12000,
        sellingPrice: 20000,
        categoryId: spiritsCategory.id,
        supplierId: globalWinesSupplier.id,
      },
    }),
    prisma.product.create({
      data: {
        organizationId: gokanaOrg.id,
        name: "Baileys Irish Cream",
        description:
          "The original Irish cream liqueur — a smooth blend of Irish whiskey, cream, and cocoa. Delicious on its own or in coffee.",
        sku: "GOK-LIQ-001",
        barcode: "GOKANA10011",
        unit: "bottle",
        costPrice: 8500,
        sellingPrice: 15000,
        categoryId: liqueurCategory.id,
        supplierId: globalWinesSupplier.id,
      },
    }),
    prisma.product.create({
      data: {
        organizationId: gokanaOrg.id,
        name: "Limoncello di Capri",
        description:
          "Authentic Italian lemon liqueur crafted from Sorrento lemons. Sweet, zesty, and refreshing served chilled.",
        sku: "GOK-LIQ-002",
        barcode: "GOKANA10012",
        unit: "bottle",
        costPrice: 7000,
        sellingPrice: 13000,
        categoryId: liqueurCategory.id,
        supplierId: globalWinesSupplier.id,
      },
    }),
  ]);

  for (const product of gokanaProducts) {
    await prisma.inventory.create({
      data: {
        warehouseId: gokanaWarehouse.id,
        productId: product.id,
        quantity: Math.floor(Math.random() * 40) + 15,
        lowStockAlert: 10,
        reorderPoint: 15,
      },
    });
  }

  console.log("✅ Gokana Wine tenant seeded");

  console.log("\n🎉 Database seeded successfully!");
  console.log("\n📋 Login Credentials:");
  console.log("   Owner  → owner@acmebiz.com  / Password@123");
  console.log("   Admin  → admin@acmebiz.com  / Password@123");
  console.log("   Member → member@acmebiz.com / Password@123");
  console.log(
    "\n🏢 Organization slugs: acme-business, archiluxe, architech, gokana-wine, hope-initiative",
  );
  console.log("   Archiluxe Owner  → owner@archiluxe.com / Password@123");
  console.log("   Architech Owner  → owner@architech.com / Password@123");
  console.log("   Gokana Wine Owner → owner@gokanawine.com / Password@123");
  console.log(
    "   Hope Initiative Owner → owner@hopeinitiative.org / Password@123",
  );
  console.log("\n📊 Sample Data Created:");
  console.log("   • 4 Plans (Free, Starter, Growth, Enterprise)");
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
    await prisma.$disconnect();
    console.log("Disconnected ");
  });
