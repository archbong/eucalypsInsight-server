// Public Customer Auth controller
import { Request, Response, NextFunction } from "express";
import { customerAuthService } from "./customer-auth.service";
import { HttpResponse } from "@shared/http/response";

export const customerAuthController = {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const {
        firstName,
        lastName,
        email,
        phone,
        password,
        address,
        city,
        state,
      } = req.body;
      if (!firstName || !email || !password) {
        return HttpResponse.badRequest(
          res,
          "firstName, email, and password are required",
        );
      }
      const result = await customerAuthService.register(
        { firstName, lastName, email, phone, password, address, city, state },
        req.org!.id,
      );
      return HttpResponse.created(res, result);
    } catch (err: any) {
      if (err.message?.includes("already exists")) {
        return res.status(409).json({ success: false, message: err.message });
      }
      next(err);
    }
  },

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return HttpResponse.badRequest(res, "email and password are required");
      }
      const result = await customerAuthService.login(
        email,
        password,
        req.org!.id,
      );
      return HttpResponse.success(res, result);
    } catch (err: any) {
      if (err.message === "Invalid email or password") {
        return res.status(401).json({ success: false, message: err.message });
      }
      next(err);
    }
  },

  async getProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const profile = await customerAuthService.getProfile(
        req.customerAuth!.customerId,
        req.customerAuth!.organizationId,
      );
      return HttpResponse.success(res, profile);
    } catch (err) {
      next(err);
    }
  },

  async updateProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const customer = await customerAuthService.getProfile(
        req.customerAuth!.customerId,
        req.customerAuth!.organizationId,
      );
      // For now, just return the profile (full update support can be added later)
      return HttpResponse.success(res, customer);
    } catch (err) {
      next(err);
    }
  },
};
