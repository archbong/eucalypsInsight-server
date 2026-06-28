import { Request, Response, NextFunction } from "express";
import { phoneAuthService } from "./phone-auth.service";
import { HttpResponse } from "@shared/http/response";

export var phoneAuthController = {
  sendOtp: async function (req: Request, res: Response, next: NextFunction) {
    try {
      var { phone } = req.body;
      if (!phone) {
        return HttpResponse.badRequest(res, "Phone number is required");
      }
      var result = await phoneAuthService.sendOtp(phone, (req as any).org.id);
      return HttpResponse.success(res, result);
    } catch (err: any) {
      if (err.message?.includes("No account found")) {
        return res.status(404).json({ success: false, message: err.message });
      }
      next(err);
    }
  },

  verifyOtp: async function (req: Request, res: Response, next: NextFunction) {
    try {
      var { phone, code } = req.body;
      if (!phone || !code) {
        return HttpResponse.badRequest(res, "Phone and code are required");
      }
      var result = await phoneAuthService.verifyOtp(phone, code, (req as any).org.id);
      return HttpResponse.success(res, result);
    } catch (err: any) {
      if (err.message === "Invalid verification code." || err.message?.includes("expired")) {
        return res.status(400).json({ success: false, message: err.message });
      }
      next(err);
    }
  },
};
