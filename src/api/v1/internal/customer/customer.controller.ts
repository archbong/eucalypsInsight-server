import { Request, Response, NextFunction } from "express";
import { customerService } from "./customer.service";
import {
  createCustomerSchema,
  updateCustomerSchema,
  customerQuerySchema,
} from "./customer.validator";
import { HttpResponse } from "@shared/http/response";
import { zodFieldError } from "@shared/utils/zodFieldError.util";

export const customerController = {
  async createCustomer(req: Request, res: Response, next: NextFunction) {
    const result = createCustomerSchema.safeParse(req.body);
    if (!result.success) {
      const treeErrors = zodFieldError(result);
      return HttpResponse.badRequest(res, "Invalid request body", treeErrors);
    }
    try {
      const customer = await customerService.createCustomer(
        result.data,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.created(res, {
        success: true,
        data: customer,
      });
    } catch (err) {
      next(err);
    }
  },

  async getCustomers(req: Request, res: Response, next: NextFunction) {
    const result = customerQuerySchema.safeParse(req.query);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Invalid query parameters",
        zodFieldError(result),
      );
    }
    try {
      const data = await customerService.getCustomers(req.org!.id, result.data);
      return HttpResponse.success(res, data);
    } catch (err) {
      next(err);
    }
  },

  async getCustomer(req: Request, res: Response, next: NextFunction) {
    try {
      const customer = await customerService.getCustomer(
        req.params.customerId as string,
        req.org!.id,
      );
      return HttpResponse.success(res, customer);
    } catch (err) {
      next(err);
    }
  },

  async updateCustomer(req: Request, res: Response, next: NextFunction) {
    const result = updateCustomerSchema.safeParse(req.body);
    if (!result.success) {
      const treeErrors = zodFieldError(result);
      return HttpResponse.badRequest(res, "Invalid request body", treeErrors);
    }
    try {
      const customer = await customerService.updateCustomer(
        req.params.customerId as string,
        result.data,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.success(res, customer);
    } catch (err) {
      next(err);
    }
  },

  async deleteCustomer(req: Request, res: Response, next: NextFunction) {
    try {
      await customerService.deleteCustomer(
        req.params.customerId as string,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.success(res, {
        success: true,
        message: "Customer deactivated successfully",
      });
    } catch (err) {
      next(err);
    }
  },

  async getCustomerStats(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await customerService.getCustomerStats(req.org!.id);
      return HttpResponse.success(res, { success: true, data: stats });
    } catch (err) {
      next(err);
    }
  },
};
