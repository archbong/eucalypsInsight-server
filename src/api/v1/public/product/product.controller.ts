import { NextFunction, Request, Response } from "express";
import { productService } from "./product.service";
import {
  createProductSchema,
  updateProductSchema,
  createCategorySchema,
  createSupplierSchema,
  productQuerySchema,
} from "./product.validator";
import { zodFieldError } from "@shared/utils/zodFieldError.util";
import { HttpResponse } from "@shared/http/response";
import { prisma } from "@lib/prisma";

export const productController = {
  // ── Categories ────────────────────────────────────────────────────────────
  async createCategory(req: Request, res: Response, next: NextFunction) {
    const result = createCategorySchema.safeParse(req.body);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Invalid request body",
        zodFieldError(result),
      );
    }
    try {
      const category = await productService.createCategory(
        result.data,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.created(res, category);
    } catch (err) {
      next(err);
    }
  },

  async getCategories(req: Request, res: Response, next: NextFunction) {
    try {
      const categories = await productService.getCategories(req.org!.id);
      return HttpResponse.success(res, categories);
    } catch (err) {
      next(err);
    }
  },

  async updateCategory(req: Request, res: Response, next: NextFunction) {
    try {
      const cat = await productService.updateCategory(
        req.params.categoryId as string,
        req.org!.id,
        req.body,
      );
      return HttpResponse.success(res, cat);
    } catch (err) {
      next(err);
    }
  },

  async deleteCategory(req: Request, res: Response, next: NextFunction) {
    try {
      await productService.deleteCategory(
        req.params.categoryId as string,
        req.org!.id,
      );
      return HttpResponse.success(res, { message: "Category deleted" });
    } catch (err) {
      next(err);
    }
  },

  // ── Suppliers ─────────────────────────────────────────────────────────────
  async createSupplier(req: Request, res: Response, next: NextFunction) {
    const result = createSupplierSchema.safeParse(req.body);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Invalid request body",
        zodFieldError(result),
      );
    }
    try {
      const supplier = await productService.createSupplier(
        result.data,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.created(res, supplier);
    } catch (err) {
      next(err);
    }
  },

  async getSuppliers(req: Request, res: Response, next: NextFunction) {
    try {
      const suppliers = await productService.getSuppliers(req.org!.id);
      return HttpResponse.success(res, suppliers);
    } catch (err) {
      next(err);
    }
  },

  async updateSupplier(req: Request, res: Response, next: NextFunction) {
    try {
      const sup = await productService.updateSupplier(
        req.params.supplierId as string,
        req.org!.id,
        req.body,
      );
      return HttpResponse.success(res, sup);
    } catch (err) {
      next(err);
    }
  },

  async deleteSupplier(req: Request, res: Response, next: NextFunction) {
    try {
      await productService.deleteSupplier(
        req.params.supplierId as string,
        req.org!.id,
      );
      return HttpResponse.success(res, { message: "Supplier deleted" });
    } catch (err) {
      next(err);
    }
  },

  // ── Products ──────────────────────────────────────────────────────────────
  async createProduct(req: Request, res: Response, next: NextFunction) {
    const result = createProductSchema.safeParse(req.body);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Invalid request body",
        zodFieldError(result),
      );
    }
    try {
      const product = await productService.createProduct(
        result.data,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.created(res, {
        success: true,
        data: product,
      });
    } catch (err) {
      next(err);
    }
  },

  async getProducts(req: Request, res: Response, next: NextFunction) {
    const result = productQuerySchema.safeParse(req.query);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Invalid request body",
        zodFieldError(result),
      );
    }
    try {
      const data = await productService.getProducts(req.org!.id, result.data);
      return HttpResponse.success(res, data);
    } catch (err) {
      next(err);
    }
  },

  async getProduct(req: Request, res: Response, next: NextFunction) {
    try {
      const product = await productService.getProduct(
        req.params.productId as string,
        req.org!.id,
      );
      return HttpResponse.success(res, product);
    } catch (err) {
      next(err);
    }
  },

  async updateProduct(req: Request, res: Response, next: NextFunction) {
    const result = updateProductSchema.safeParse(req.body);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Invalid request body",
        zodFieldError(result),
      );
    }
    try {
      const product = await productService.updateProduct(
        req.params.productId as string,
        result.data,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.success(res, product);
    } catch (err) {
      next(err);
    }
  },

  async deleteProduct(req: Request, res: Response, next: NextFunction) {
    try {
      await productService.deleteProduct(
        req.params.productId as string,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.success(res, {
        success: true,
        message: "Product deactivated successfully",
      });
    } catch (err) {
      next(err);
    }
  },

  async bulkCreate(req: Request, res: Response, next: NextFunction) {
    try {
      const { items } = req.body;
      if (!Array.isArray(items) || items.length === 0) {
        return HttpResponse.badRequest(res, "items must be a non-empty array");
      }

      // Create import job record
      const importJob = await prisma.importJob.create({
        data: {
          organizationId: req.org!.id,
          type: "products",
          status: "pending",
          items: items,
          createdById: req.auth!.userId,
        },
      });

      // Try to enqueue; fall back to sync processing if queue unavailable
      let queued = false;
      try {
        const { enqueue } = await import("@lib/queue");
        const jobId = await enqueue("process-import", {
          importJobId: importJob.id,
          fileKey: "",
          type: "products",
        });
        queued = !!jobId;
      } catch {
        // Queue unavailable — process synchronously below
      }

      if (!queued) {
        // Fallback: process synchronously
        const result = await productService.bulkCreate(
          items,
          req.org!.id,
          req.auth!.userId,
        );
        await prisma.importJob.update({
          where: { id: importJob.id },
          data: {
            status: "completed",
            result: result,
            completedAt: new Date(),
          },
        });
        return HttpResponse.created(res, {
          jobId: importJob.id,
          queued: false,
          ...result,
        });
      }

      return HttpResponse.created(res, {
        jobId: importJob.id,
        queued: true,
        message: `Import of ${items.length} products has been queued and will be processed in the background.`,
      });
    } catch (err) {
      next(err);
    }
  },

  async bulkUpdateStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { ids, status } = req.body;
      if (!Array.isArray(ids) || ids.length === 0) {
        return HttpResponse.badRequest(res, "ids must be a non-empty array");
      }
      if (!status || !["active", "inactive", "archived"].includes(status)) {
        return HttpResponse.badRequest(
          res,
          "status must be 'active', 'inactive', or 'archived'",
        );
      }
      const count = await productService.bulkUpdateStatus(
        ids,
        req.org!.id,
        status,
      );
      return HttpResponse.success(res, { updated: count });
    } catch (err) {
      next(err);
    }
  },

  async bulkDelete(req: Request, res: Response, next: NextFunction) {
    try {
      const { ids } = req.body;
      if (!Array.isArray(ids) || ids.length === 0) {
        return HttpResponse.badRequest(res, "ids must be a non-empty array");
      }
      const count = await productService.bulkDelete(
        ids,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.success(res, { deleted: count });
    } catch (err) {
      next(err);
    }
  },

  async getProductStats(req: Request, res: Response, next: NextFunction) {
    try {
      const orgId = (req.query.orgId as string) || req.org?.id;
      if (!orgId) {
        return HttpResponse.badRequest(res, "Organization ID is required");
      }
      const stats = await productService.getProductStats(orgId);
      return HttpResponse.success(res, { success: true, data: stats });
    } catch (err) {
      next(err);
    }
  },
  async addMedia(req: Request, res: Response, next: NextFunction) {
    try {
      const { url, type, isPrimary } = req.body;
      if (!url) return HttpResponse.badRequest(res, "URL is required");
      const product = await productService.addMedia(
        req.params.productId as string,
        req.org!.id,
        { url, type: type || "image", isPrimary },
      );
      return HttpResponse.success(res, product);
    } catch (err) {
      next(err);
    }
  },

  async deleteMedia(req: Request, res: Response, next: NextFunction) {
    try {
      await productService.deleteMedia(
        req.params.mediaId as string,
        req.org!.id,
      );
      return HttpResponse.success(res, { message: "Media deleted" });
    } catch (err) {
      next(err);
    }
  },

  async setPrimaryMedia(req: Request, res: Response, next: NextFunction) {
    try {
      const product = await productService.setPrimaryMedia(
        req.params.mediaId as string,
        req.org!.id,
      );
      return HttpResponse.success(res, product);
    } catch (err) {
      next(err);
    }
  },
};
