import { Request, Response, NextFunction } from "express";
import { inventoryService } from "./inventory.service";
import {
  stockMovementSchema,
  stockTransferSchema,
  createPurchaseOrderSchema,
  receivePurchaseOrderSchema,
  inventoryQuerySchema,
} from "./inventory.validator";
import { HttpResponse } from "@shared/http/response";
import { zodFieldError } from "@shared/utils/zodFieldError.util";

export const inventoryController = {
  async getInventory(req: Request, res: Response, next: NextFunction) {
    const result = inventoryQuerySchema.safeParse(req.query);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Invalid query parameters",
        zodFieldError(result),
      );
    }
    try {
      const data = await inventoryService.getInventory(
        (req as any).org.id,
        result.data,
      );
      return HttpResponse.success(res, data);
    } catch (err) {
      next(err);
    }
  },

  async recordMovement(req: Request, res: Response, next: NextFunction) {
    const result = stockMovementSchema.safeParse(req.body);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Invalid request body",
        zodFieldError(result),
      );
    }
    try {
      const data = await inventoryService.recordMovement(
        result.data,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.created(res, data);
    } catch (err) {
      next(err);
    }
  },

  async createStockTransfer(req: Request, res: Response, next: NextFunction) {
    const result = stockTransferSchema.safeParse(req.body);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Invalid request body",
        zodFieldError(result),
      );
    }
    try {
      const transfer = await inventoryService.createStockTransfer(
        result.data,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.created(res, transfer);
    } catch (err) {
      next(err);
    }
  },

  async completeStockTransfer(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await inventoryService.completeStockTransfer(
        req.params.transferId as string,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.success(res, data);
    } catch (err) {
      next(err);
    }
  },

  async createPurchaseOrder(req: Request, res: Response, next: NextFunction) {
    const result = createPurchaseOrderSchema.safeParse(req.body);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Invalid request body",
        zodFieldError(result),
      );
    }
    try {
      const po = await inventoryService.createPurchaseOrder(
        result.data,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.created(res, po);
    } catch (err) {
      next(err);
    }
  },

  async receivePurchaseOrder(req: Request, res: Response, next: NextFunction) {
    const result = receivePurchaseOrderSchema.safeParse(req.body);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Invalid request body",
        zodFieldError(result),
      );
    }
    try {
      const data = await inventoryService.receivePurchaseOrder(
        req.params.poId as string,
        result.data,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.success(res, data);
    } catch (err) {
      next(err);
    }
  },

  async getPurchaseOrders(req: Request, res: Response, next: NextFunction) {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 10;
      const result = await inventoryService.getPurchaseOrders(
        req.org!.id,
        page,
        limit,
      );
      return HttpResponse.successWithMeta(res, result.data, {
        page: result.meta.page,
        limit: result.meta.limit,
        total: result.meta.total,
      });
    } catch (err) {
      next(err);
    }
  },

  async getPurchaseOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const po = await inventoryService.getPurchaseOrder(
        req.params.poId as string,
        req.org!.id,
      );
      return HttpResponse.success(res, po);
    } catch (err) {
      next(err);
    }
  },

  async updatePurchaseOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const po = await inventoryService.updatePurchaseOrder(
        req.params.poId as string,
        req.org!.id,
        req.body as any,
      );
      return HttpResponse.success(res, po);
    } catch (err) {
      next(err);
    }
  },

  async cancelPurchaseOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const po = await inventoryService.cancelPurchaseOrder(
        req.params.poId as string,
        req.org!.id,
        req.body.reason,
      );
      return HttpResponse.success(res, po);
    } catch (err) {
      next(err);
    }
  },

  async getInventoryValuation(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await inventoryService.getInventoryValuation(req.org!.id);
      return HttpResponse.success(res, data);
    } catch (err) {
      next(err);
    }
  },
};
