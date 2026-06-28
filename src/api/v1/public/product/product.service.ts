import { prisma } from "@lib/prisma";
import { auditService } from "@v1/system/audit/audit.service";
import { Prisma } from "@prisma/client";
import type {
  CreateProductInput,
  UpdateProductInput,
  CreateCategoryInput,
  CreateSupplierInput,
  ProductQueryInput,
} from "./product.validator";

export const productService = {
  // ── Categories ────────────────────────────────────────────────────────────
  async createCategory(
    input: CreateCategoryInput,
    organizationId: string,
    userId: string,
  ) {
    const existing = await prisma.category.findFirst({
      where: { organizationId, name: input.name },
    });
    if (existing) {
      throw new Error(`Category "${input.name}" already exists`);
    }
    const category = await prisma.category.create({
      data: { ...input, organizationId },
    });
    await auditService.log({
      action: "CREATED",
      entity: "Category",
      entityId: category.id,
      organizationId,
      userId,
    });
    return category;
  },

  async getCategories(organizationId: string) {
    return prisma.category.findMany({
      where: { organizationId },
      include: { children: true, _count: { select: { products: true } } },
      orderBy: { name: "asc" },
    });
  },

  async updateCategory(
    categoryId: string,
    organizationId: string,
    data: Partial<CreateCategoryInput>,
  ) {
    await prisma.category.findFirstOrThrow({
      where: { id: categoryId, organizationId },
    });
    return prisma.category.update({
      where: { id: categoryId },
      data,
    });
  },

  async deleteCategory(categoryId: string, organizationId: string) {
    await prisma.category.findFirstOrThrow({
      where: { id: categoryId, organizationId },
    });
    await prisma.category.delete({ where: { id: categoryId } });
  },

  // ── Suppliers ─────────────────────────────────────────────────────────────
  async createSupplier(
    input: CreateSupplierInput,
    organizationId: string,
    userId: string,
  ) {
    const supplier = await prisma.supplier.create({
      data: { ...input, organizationId },
    });
    await auditService.log({
      action: "CREATED",
      entity: "Supplier",
      entityId: supplier.id,
      organizationId,
      userId,
    });
    return supplier;
  },

  async getSuppliers(organizationId: string) {
    return prisma.supplier.findMany({
      where: { organizationId, isActive: true },
      include: {
        products: { select: { id: true } },
        purchaseOrders: { select: { id: true } },
      },
      orderBy: { name: "asc" },
    });
  },

  async updateSupplier(
    supplierId: string,
    organizationId: string,
    data: Partial<CreateSupplierInput>,
  ) {
    await prisma.supplier.findFirstOrThrow({
      where: { id: supplierId, organizationId },
    });
    return prisma.supplier.update({
      where: { id: supplierId },
      data,
    });
  },

  async deleteSupplier(supplierId: string, organizationId: string) {
    await prisma.supplier.findFirstOrThrow({
      where: { id: supplierId, organizationId },
    });
    await prisma.supplier.delete({ where: { id: supplierId } });
  },

  // ── Products ──────────────────────────────────────────────────────────────
  async createProduct(
    input: CreateProductInput,
    organizationId: string,
    userId: string,
  ) {
    const { variants, media, ...productData } = input;

    const product = await prisma.product.create({
      data: {
        ...productData,
        organizationId,
        variants: variants ? { create: variants } : undefined,
        media: media ? { create: media } : undefined,
      },
      include: { variants: true, media: true, category: true, supplier: true },
    });

    await auditService.log({
      action: "CREATED",
      entity: "Product",
      entityId: product.id,
      organizationId,
      userId,
      metadata: { name: product.name, sku: product.sku },
    });

    return product;
  },

  async getProducts(organizationId: string, query: ProductQueryInput) {
    const { search, categoryId, supplierId, isActive, page, limit } = query;
    const skip = (page - 1) * limit;

    const where: Prisma.ProductWhereInput = {
      organizationId,
      ...(isActive !== undefined && { isActive }),
      ...(categoryId && { categoryId }),
      ...(supplierId && { supplierId }),
      ...(search && {
        OR: [
          { name: { contains: search, mode: "insensitive" } },
          { sku: { contains: search, mode: "insensitive" } },
          { barcode: { contains: search, mode: "insensitive" } },
        ],
      }),
    };

    const [products, total] = await prisma.$transaction([
      prisma.product.findMany({
        where,
        include: {
          category: true,
          supplier: true,
          variants: true,
          media: { where: { isPrimary: true }, take: 1 },
          inventory: {
            select: { quantity: true, lowStockAlert: true },
          },
        },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.product.count({ where }),
    ]);

    return {
      products,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  async getProduct(productId: string, organizationId: string) {
    const product = await prisma.product.findFirst({
      where: { id: productId, organizationId },
      include: {
        category: true,
        supplier: true,
        variants: true,
        media: true,
        inventory: {
          include: {
            warehouse: true,
            movements: { orderBy: { createdAt: "desc" }, take: 10 },
          },
        },
      },
    });

    if (!product) throw new Error("Product not found");
    return product;
  },

  async updateProduct(
    productId: string,
    input: UpdateProductInput,
    organizationId: string,
    userId: string,
  ) {
    const { variants, media, ...productData } = input;

    const product = await prisma.$transaction(async (tx) => {
      // Replace variants if provided
      if (variants !== undefined) {
        await tx.productVariant.deleteMany({ where: { productId } });
        if (variants.length > 0) {
          await tx.productVariant.createMany({
            data: variants.map((v) => ({ ...v, productId })),
          });
        }
      }

      return tx.product.update({
        where: { id: productId, organizationId },
        data: productData,
        include: { variants: true, media: true },
      });
    });

    await auditService.log({
      action: "UPDATED",
      entity: "Product",
      entityId: product.id,
      organizationId,
      userId,
      metadata: productData,
    });

    return product;
  },

  async deleteProduct(
    productId: string,
    organizationId: string,
    userId: string,
  ) {
    await prisma.product.update({
      where: { id: productId, organizationId },
      data: { isActive: false },
    });

    await auditService.log({
      action: "DELETED",
      entity: "Product",
      entityId: productId,
      organizationId,
      userId,
    });
  },

  // ── Product Analytics ─────────────────────────────────────────────────────
  async addMedia(
    productId: string,
    organizationId: string,
    data: { url: string; type: string; isPrimary?: boolean },
  ) {
    await prisma.product.findFirstOrThrow({
      where: { id: productId, organizationId },
    });

    if (data.isPrimary) {
      await prisma.productMedia.updateMany({
        where: { productId },
        data: { isPrimary: false },
      });
    }

    await prisma.productMedia.create({
      data: { ...data, productId },
    });

    return prisma.product.findUnique({
      where: { id: productId },
      include: { media: true },
    });
  },

  async deleteMedia(mediaId: string, organizationId: string) {
    const media = await prisma.productMedia.findFirst({
      where: { id: mediaId, product: { organizationId } },
    });
    if (!media) throw new Error("Media not found");
    await prisma.productMedia.delete({ where: { id: mediaId } });
  },

  async setPrimaryMedia(mediaId: string, organizationId: string) {
    const media = await prisma.productMedia.findFirst({
      where: { id: mediaId, product: { organizationId } },
    });
    if (!media) throw new Error("Media not found");

    await prisma.productMedia.updateMany({
      where: { productId: media.productId },
      data: { isPrimary: false },
    });

    await prisma.productMedia.update({
      where: { id: mediaId },
      data: { isPrimary: true },
    });

    return prisma.product.findUnique({
      where: { id: media.productId },
      include: { media: true },
    });
  },

  async bulkCreate(items: any[], organizationId: string, userId: string) {
    const results: any[] = [];
    const errors: any[] = [];

    for (const item of items) {
      try {
        const { variants, media, category, supplier, ...productData } = item;
        if (!productData.unit) productData.unit = "piece";
        if (productData.costPrice !== undefined && productData.costPrice !== "")
          productData.costPrice = Number(
            String(productData.costPrice).replace(/[$,]/g, ""),
          );
        else productData.costPrice = 0;
        if (
          productData.sellingPrice !== undefined &&
          productData.sellingPrice !== ""
        )
          productData.sellingPrice = Number(
            String(productData.sellingPrice).replace(/[$,]/g, ""),
          );
        else productData.sellingPrice = 0;

        // Resolve category by name
        let categoryId: string | undefined;
        if (category || item.categoryId) {
          const catName = (category || item.categoryId) as string;
          const cat = await prisma.category.findFirst({
            where: {
              organizationId,
              name: { equals: catName, mode: "insensitive" },
            },
          });
          if (!cat) {
            const newCat = await prisma.category.create({
              data: { name: catName, organizationId },
            });
            categoryId = newCat.id;
          } else {
            categoryId = cat.id;
          }
        }

        // Resolve supplier by name
        let supplierId: string | undefined;
        if (supplier || item.supplierId) {
          const supName = (supplier || item.supplierId) as string;
          const sup = await prisma.supplier.findFirst({
            where: {
              organizationId,
              name: { equals: supName, mode: "insensitive" },
            },
          });
          if (!sup) {
            const newSup = await prisma.supplier.create({
              data: { name: supName, organizationId },
            });
            supplierId = newSup.id;
          } else {
            supplierId = sup.id;
          }
        }

        await prisma.product.create({
          data: {
            ...productData,
            organizationId,
            ...(categoryId && { categoryId }),
            ...(supplierId && { supplierId }),
            variants: variants
              ? {
                  create: variants.map((v: any) => ({
                    name: v.name || v.sku || "Default",
                    sku: v.sku,
                    costPrice:
                      Number(v.costPrice) || productData.costPrice || 0,
                    sellingPrice:
                      Number(v.sellingPrice) || productData.sellingPrice || 0,
                    attributes: v.attributes || {},
                  })),
                }
              : undefined,
          },
        });

        results.push(productData.name || item.name);
      } catch (err: any) {
        errors.push({ name: item.name || "unknown", error: err.message });
      }
    }

    await auditService.log({
      action: "CREATED",
      entity: "Product",
      entityId: "bulk",
      organizationId,
      userId,
      metadata: { imported: results.length, errors: errors.length },
    });

    return {
      imported: results.length,
      errorCount: errors.length,
      errorDetails: errors,
    };
  },

  async bulkUpdateStatus(
    ids: string[],
    organizationId: string,
    status: string,
  ) {
    const isActive = status === "active";
    const result = await prisma.product.updateMany({
      where: { id: { in: ids }, organizationId },
      data: { isActive },
    });
    return result.count;
  },

  async bulkDelete(ids: string[], organizationId: string, userId: string) {
    const result = await prisma.product.updateMany({
      where: { id: { in: ids }, organizationId },
      data: { isActive: false },
    });
    await auditService.log({
      action: "DELETED",
      entity: "Product",
      entityId: ids.join(","),
      organizationId,
      userId,
      metadata: { count: result.count },
    });
    return result.count;
  },

  // ── Product Analytics ─────────────────────────────────────────────────────
  async getProductStats(organizationId: string) {
    const [total, active, byCategory, topProducts] = await Promise.all([
      prisma.product.count({ where: { organizationId } }),
      prisma.product.count({ where: { organizationId, isActive: true } }),
      prisma.category.findMany({
        where: { organizationId },
        include: { _count: { select: { products: true } } },
      }),
      prisma.product.findMany({
        where: { organizationId },
        include: {
          inventory: { select: { quantity: true } },
          _count: { select: { purchaseOrderItems: true } },
        },
        orderBy: { purchaseOrderItems: { _count: "desc" } },
        take: 10,
      }),
    ]);

    return { total, active, inactive: total - active, byCategory, topProducts };
  },
};
