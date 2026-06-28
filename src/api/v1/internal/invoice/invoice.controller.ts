import { NextFunction, Request, Response } from "express";
import { invoiceService } from "./invoice.service";
import { updateInvoiceSchema, invoiceQuerySchema } from "./invoice.validator";
import { HttpResponse } from "@shared/http/response";
import { zodFieldError } from "@shared/utils/zodFieldError.util";

export const invoiceController = {
  async getInvoices(req: Request, res: Response, next: NextFunction) {
    const result = invoiceQuerySchema.safeParse(req.query);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Invalid query parameters",
        zodFieldError(result),
      );
    }
    try {
      const data = await invoiceService.getInvoices(req.org!.id, result.data);
      return HttpResponse.success(res, data);
    } catch (err) {
      next(err);
    }
  },

  async getInvoice(req: Request, res: Response, next: NextFunction) {
    try {
      const invoice = await invoiceService.getInvoice(
        req.params.invoiceId as string,
        req.org!.id,
      );
      return HttpResponse.success(res, invoice);
    } catch (err) {
      next(err);
    }
  },

  async updateInvoice(req: Request, res: Response, next: NextFunction) {
    const result = updateInvoiceSchema.safeParse(req.body);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Invalid request body",
        zodFieldError(result),
      );
    }
    try {
      const invoice = await invoiceService.updateInvoice(
        req.params.invoiceId as string,
        result.data,
        req.org!.id,
        req.auth!.userId,
      );
      return HttpResponse.success(res, invoice);
    } catch (err) {
      next(err);
    }
  },

  async getInvoiceStats(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await invoiceService.getInvoiceStats((req as any).org.id);
      return HttpResponse.success(res, stats);
    } catch (err) {
      next(err);
    }
  },

  async downloadInvoice(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await invoiceService.downloadInvoice(
        req.params.invoiceId as string,
        req.org!.id,
      );
      res.setHeader("Content-Type", "application/pdf");
      res.setHeader(
        "Content-Disposition",
        `attachment; filename="invoice-${result.number}.pdf"`,
      );
      res.send(result.pdf);
    } catch (err) {
      next(err);
    }
  },
};
