import { Request, Response, NextFunction } from "express";
import { contactSchema } from "./contact.validator";
import { contactService } from "./contact.service";
import { HttpResponse } from "@shared/http/response";
import { zodFieldError } from "@shared/utils/zodFieldError.util";

export const contactController = {
  async createContact(req: Request, res: Response, next: NextFunction) {
    const result = contactSchema.safeParse(req.body);
    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Invalid request body",
        zodFieldError(result),
      );
    }

    try {
      const contact = await contactService.createContact(
        result.data,
        req.org!.id,
      );
      return HttpResponse.created(res, contact);
    } catch (err) {
      next(err);
    }
  },

  async getContacts(req: Request, res: Response, next: NextFunction) {
    try {
      const contacts = await contactService.getContacts(req.org!.id);
      return HttpResponse.success(res, { data: contacts });
    } catch (err) {
      next(err);
    }
  },

  async getContact(req: Request, res: Response, next: NextFunction) {
    try {
      const contact = await contactService.getContact(
        req.params.contactId as string,
        req.org!.id,
      );
      return HttpResponse.success(res, contact);
    } catch (err) {
      next(err);
    }
  },

  async deleteContact(req: Request, res: Response, next: NextFunction) {
    try {
      await contactService.deleteContact(
        req.params.contactId as string,
        req.org!.id,
      );
      return HttpResponse.success(res, {
        message: "Contact deleted successfully",
      });
    } catch (err) {
      next(err);
    }
  },

  async getContactStats(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await contactService.getContactStats(req.org!.id);
      return HttpResponse.success(res, stats);
    } catch (err) {
      next(err);
    }
  },
};
