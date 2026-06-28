import { Request, Response, NextFunction } from "express";
import { billingService } from "./billing.service";
import {
  initializePaymentSchema,
  verifyPaymentSchema,
  createPlanSchema,
} from "./billing.validator";
import { zodFieldError } from "@shared/utils/zodFieldError.util";
import { HttpResponse } from "@shared/http/response";

export const billingController = {
  // Get Plans
  async getPlans(req: Request, res: Response, next: NextFunction) {
    try {
      const plans = await billingService.getPlans();
      return HttpResponse.success(res, plans);
    } catch (err) {
      next(err);
    }
  },

  // Create Plan
  async createPlan(req: Request, res: Response, next: NextFunction) {
    const result = createPlanSchema.safeParse(req.body);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Invalid request body",
        zodFieldError(result),
      );
    }
    try {
      const plan = await billingService.createPlan(result.data);
      res.status(201).json({ success: true, data: plan });
    } catch (err) {
      next(err);
    }
  },

  // Initialize Payment
  async initializePayment(req: Request, res: Response, next: NextFunction) {
    const result = initializePaymentSchema.safeParse(req.body);

    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Invalid request body",
        zodFieldError(result),
      );
    }

    try {
      const data = await billingService.initializePayment(
        result.data,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.success(res, data);
    } catch (err) {
      next(err);
    }
  },

  async verifyPayment(req: Request, res: Response, next: NextFunction) {
    const result = verifyPaymentSchema.safeParse(req.query);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Invalid request query",
        zodFieldError(result),
      );
    }
    try {
      const subscription = await billingService.verifyPayment(
        result.data.transaction_id,
      );
      return HttpResponse.success(res, subscription);
    } catch (err) {
      next(err);
    }
  },

  async getSubscription(req: Request, res: Response, next: NextFunction) {
    try {
      const subscription = await billingService.getSubscription(req.org!.id);
      return HttpResponse.success(res, subscription);
    } catch (err) {
      next(err);
    }
  },

  async cancelSubscription(req: Request, res: Response, next: NextFunction) {
    try {
      const subscription = await billingService.cancelSubscription(
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.success(res, subscription);
    } catch (err) {
      next(err);
    }
  },

  async handleWebhook(req: Request, res: Response, next: NextFunction) {
    const signature = req.headers["verif-hash"] as string;
    if (!signature) {
      return HttpResponse.unauthorized(res, "No signature provided");
    }

    try {
      await billingService.handleWebhook(
        req.body,
        signature,
        req.rawBody || "",
      );
      return HttpResponse.success(res, { success: true });
    } catch (err) {
      next(err);
    }
  },
};
