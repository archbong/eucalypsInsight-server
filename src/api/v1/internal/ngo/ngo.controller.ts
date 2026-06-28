import { Request, Response, NextFunction } from "express";
import { ngoService, NgoContentType } from "./ngo.service";
import { HttpResponse } from "@shared/http/response";

export const ngoController = {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const items = await ngoService.list(req.org!.id, req.params.type as NgoContentType);
      return HttpResponse.success(res, items);
    } catch (err) { next(err); }
  },

  async get(req: Request, res: Response, next: NextFunction) {
    try {
      const item = await ngoService.get(req.org!.id, req.params.type as NgoContentType, req.params.slug as string);
      if (!item) return HttpResponse.notFound(res, "Content not found");
      return HttpResponse.success(res, item);
    } catch (err) { next(err); }
  },

  async upsert(req: Request, res: Response, next: NextFunction) {
    try {
      const { slug, title, data, isFeatured, sortOrder } = req.body;
      const item = await ngoService.upsert(req.org!.id, req.params.type as NgoContentType, slug, title, data, isFeatured, sortOrder);
      return HttpResponse.success(res, item);
    } catch (err) { next(err); }
  },

  async delete(req: Request, res: Response, next: NextFunction) {
    try {
      await ngoService.delete(req.org!.id, req.params.type as NgoContentType, req.params.slug as string);
      return HttpResponse.success(res, { message: "Deleted" });
    } catch (err) { next(err); }
  },
};
