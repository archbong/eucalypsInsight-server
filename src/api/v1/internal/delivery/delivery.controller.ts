import { Request, Response, NextFunction } from "express";
import { deliveryService } from "./delivery.service";
import {
  updateDeliverySchema,
  deliveryQuerySchema,
} from "./delivery.validator";
import { HttpResponse } from "@shared/http/response";
import { zodFieldError } from "@shared/utils/zodFieldError.util";

export const deliveryController = {
  async getDeliveries(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    const result = deliveryQuerySchema.safeParse(req.query);
    if (!result.success) {
      HttpResponse.badRequest(res, "Validation failed", zodFieldError(result));
      return;
    }
    try {
      const data = await deliveryService.getDeliveries(
        (req as any).org.id,
        result.data,
      );
      HttpResponse.success(res, data);
    } catch (err) {
      next(err);
    }
  },

  async getDelivery(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const delivery = await deliveryService.getDelivery(
        req.params.deliveryId as string,
        (req as any).org.id,
      );
      HttpResponse.success(res, delivery);
    } catch (err) {
      next(err);
    }
  },

  async updateDelivery(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    const result = updateDeliverySchema.safeParse(req.body);
    if (!result.success) {
      HttpResponse.badRequest(res, "Validation failed", zodFieldError(result));
      return;
    }
    try {
      const delivery = await deliveryService.updateDelivery(
        req.params.deliveryId as string,
        result.data,
        (req as any).org.id,
        req.auth!.userId,
      );
      HttpResponse.success(res, delivery);
    } catch (err) {
      next(err);
    }
  },

  async getDeliveryStats(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const stats = await deliveryService.getDeliveryStats((req as any).org.id);
      HttpResponse.success(res, stats);
    } catch (err) {
      next(err);
    }
  },
};
