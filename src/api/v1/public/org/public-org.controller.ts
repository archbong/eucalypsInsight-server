import { Request, Response, NextFunction } from "express";
import { prisma } from "@lib/prisma";
import { HttpResponse } from "@shared/http/response";
import { getCurrencyForCountry, convertCurrency } from "@shared/utils/currency";

export const publicOrgController = {
  /** Get public organization profile */
  async getProfile(req: Request, res: Response, next: NextFunction) {
    try {
      const slug = req.params.slug as string;
      const org = await prisma.organization.findUnique({
        where: { slug },
        select: {
          name: true,
          slug: true,
          description: true,
          email: true,
          contact: true,
          location: true,
          country: true,
          industry: true,
          createdAt: true,
        },
      });

      if (!org) return HttpResponse.notFound(res, "Organization not found");

      return HttpResponse.success(res, {
        ...org,
        currency: getCurrencyForCountry(org.country),
      });
    } catch (err) {
      next(err);
    }
  },

  /** Convert currency based on organization's country */
  async convertCurrency(req: Request, res: Response, next: NextFunction) {
    try {
      const slug = req.params.slug as string;
      const amount = parseFloat(req.query.amount as string);
      const to = (req.query.to as string)?.toUpperCase() || "USD";

      if (isNaN(amount) || amount <= 0) {
        return HttpResponse.badRequest(res, "Invalid amount");
      }

      const org = await prisma.organization.findUnique({
        where: { slug },
        select: { country: true },
      });

      if (!org) return HttpResponse.notFound(res, "Organization not found");

      const from = getCurrencyForCountry(org.country);
      const result = convertCurrency(amount, from, to);

      return HttpResponse.success(res, result);
    } catch (err) {
      next(err);
    }
  },

  async getPaymentConfig(req: Request, res: Response, next: NextFunction) {
    try {
      var orgId = (req as any).org.id;
      var config = await prisma.organizationPaymentConfig.findUnique({
        where: { organizationId: orgId },
        select: { publicKey: true, provider: true },
      });
      return HttpResponse.success(res, {
        publicKey: config ? config.publicKey : null,
        provider: config ? config.provider : "flutterwave",
      });
    } catch (err) {
      next(err);
    }
  },
};
