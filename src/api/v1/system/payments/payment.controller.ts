// src/api/v1/system/payments/payment.controller.ts
import { Request, Response, NextFunction } from "express";
import { paymentService } from "./payment.service";
import { HttpResponse } from "@shared/http/response";

export const paymentController = {
  async handleWebhook(req: Request, res: Response, next: NextFunction) {
    try {
      const provider = (req.params.provider as string) || "flutterwave";
      const orgSlug = req.params.orgSlug as string | undefined;

      if (!["flutterwave", "moniepoint"].includes(provider)) {
        return HttpResponse.badRequest(res, "Invalid provider");
      }

      const signature =
        (req.headers["verif-hash"] as string) ||
        (req.headers["x-webhook-signature"] as string) ||
        "";

      if (!signature) {
        return res.status(401).json({
          success: false,
          message: "Missing webhook signature",
        });
      }

      const result = await paymentService.processWebhook(
        provider as "flutterwave" | "moniepoint",
        req.body,
        signature,
        (req as any).rawBody || JSON.stringify(req.body),
        orgSlug,
      );

      return HttpResponse.success(res, result);
    } catch (err: any) {
      if (err.message === "Invalid webhook signature") {
        return res.status(401).json({
          success: false,
          message: "Invalid webhook signature",
        });
      }
      if (err.message === "Organization not found") {
        return res.status(404).json({
          success: false,
          message: "Organization not found",
        });
      }
      next(err);
    }
  },

  async initializePayment(req: Request, res: Response, next: NextFunction) {
    try {
      const { saleId } = req.body;
      if (!saleId) {
        return HttpResponse.badRequest(res, "saleId is required");
      }
      const result = await paymentService.initializeSalePayment(
        saleId,
        req.org!.id,
      );
      return HttpResponse.success(res, result);
    } catch (err) {
      next(err);
    }
  },

  async getPaymentConfig(req: Request, res: Response, next: NextFunction) {
    try {
      const config = await paymentService.getPaymentConfig(req.org!.id);
      return HttpResponse.success(res, config);
    } catch (err) {
      next(err);
    }
  },

  async savePaymentConfig(req: Request, res: Response, next: NextFunction) {
    try {
      const config = await paymentService.savePaymentConfig(
        req.org!.id,
        req.body,
      );
      // Never expose secrets in response
      const { secretKey, webhookSecret, encryptionKey, ...safe } =
        config as any;
      return HttpResponse.success(res, safe);
    } catch (err) {
      next(err);
    }
  },
};
