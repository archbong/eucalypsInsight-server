import { Request, Response, NextFunction } from "express";
import { apiKeyService } from "./api-keys.service";
import { HttpResponse } from "@shared/http/response";

export const apiKeyController = {
  async listKeys(req: Request, res: Response, next: NextFunction) {
    try {
      const keys = await apiKeyService.listKeys(req.org!.id);
      return HttpResponse.success(res, keys);
    } catch (err) {
      next(err);
    }
  },

  async createKey(req: Request, res: Response, next: NextFunction) {
    try {
      const { name } = req.body;
      const key = await apiKeyService.createKey(
        req.org!.id,
        name || "API Key",
        req.auth!.userId,
      );
      return HttpResponse.created(res, key);
    } catch (err) {
      next(err);
    }
  },

  async revokeKey(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await apiKeyService.revokeKey(
        req.params.keyId as string,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.success(res, result);
    } catch (err) {
      next(err);
    }
  },
};
