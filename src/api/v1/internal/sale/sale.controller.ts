import { Request, Response, NextFunction } from "express";
import { saleService } from "./sale.service";
import {
  createSaleSchema,
  updateSaleStatusSchema,
  updatePaymentSchema,
  saleQuerySchema,
} from "./sale.validator";
import { HttpResponse } from "@shared/http/response";
import { zodFieldError } from "@shared/utils/zodFieldError.util";

export const saleController = {
  async createSale(req: Request, res: Response, next: NextFunction) {
    const result = createSaleSchema.safeParse(req.body);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Invalid request body",
        zodFieldError(result),
      );
    }

    try {
      const sale = await saleService.createSale(
        result.data,
        req.org!.id,
        req.auth?.userId || null,
      );
      return HttpResponse.created(res, sale);
    } catch (err) {
      next(err);
    }
  },

  async getSales(req: Request, res: Response, next: NextFunction) {
    const result = saleQuerySchema.safeParse(req.query);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Invalid request query",
        zodFieldError(result),
      );
    }
    try {
      const data = await saleService.getSales(req.org!.id, result.data);
      return HttpResponse.success(res, data);
    } catch (err) {
      next(err);
    }
  },

  async getSale(req: Request, res: Response, next: NextFunction) {
    try {
      const sale = await saleService.getSale(
        req.params.saleId as string,
        req.org!.id,
      );
      return HttpResponse.success(res, sale);
    } catch (err) {
      next(err);
    }
  },

  async updateSaleStatus(req: Request, res: Response, next: NextFunction) {
    const result = updateSaleStatusSchema.safeParse(req.body);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Invalid request body",
        zodFieldError(result),
      );
    }
    try {
      const sale = await saleService.updateSaleStatus(
        req.params.saleId as string,
        result.data,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.success(res, sale);
    } catch (err) {
      next(err);
    }
  },

  async updatePayment(req: Request, res: Response, next: NextFunction) {
    const result = updatePaymentSchema.safeParse(req.body);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Invalid request body",
        zodFieldError(result),
      );
    }
    try {
      const sale = await saleService.updatePayment(
        req.params.saleId as string,
        result.data,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.success(res, sale);
    } catch (err) {
      next(err);
    }
  },

  async cancelSale(req: Request, res: Response, next: NextFunction) {
    try {
      const data = await saleService.cancelSale(
        req.params.saleId as string,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.success(res, data);
    } catch (err) {
      next(err);
    }
  },

  async getSalesStats(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await saleService.getSalesStats(req.org!.id);
      return HttpResponse.success(res, stats);
    } catch (err) {
      next(err);
    }
  },
};
