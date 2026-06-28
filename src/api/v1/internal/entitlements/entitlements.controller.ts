import { Request, Response, NextFunction } from "express";
import { getEntitlements } from "./entitlements.service";
import { HttpResponse } from "@shared/http/response";

export const entitlementsController = {
  async getEntitlements(
    req: Request,
    res: Response,
    _next: NextFunction,
  ): Promise<void> {
    try {
      const org = (req as any).org;

      if (!org) {
        HttpResponse.badRequest(res, "Organization context missing");
        return;
      }

      const entitlements = await getEntitlements({
        id: org.id,
        plan: org.plan,
        industry: org.industry,
      });

      HttpResponse.success(res, entitlements);
    } catch (err: any) {
      HttpResponse.error(
        res,
        "ENTITLEMENTS_ERROR",
        err.message || "Failed to resolve entitlements",
        500,
      );
    }
  },
};
