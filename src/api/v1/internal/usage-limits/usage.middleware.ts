import { Request, Response, NextFunction } from "express";
import { UsageEngine } from "./usage.engine";
import { UsageMetric } from "./usage.types";
import { prisma } from "@lib/prisma";

export const requireUsageLimit = (metric: UsageMetric) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const org = req.org;

    if (!org) {
      res.status(401).json({
        success: false,
        message: "Organization context missing"
      });
      return;
    }

    // 👇 fetch usage dynamically (you will optimize later)
    const usage = await getUsage(metric, org.id);

    const result = UsageEngine.check(metric, usage, {
      plan: org?.plan
    });

    if (!result.allowed) {
      res.status(403).json({
        success: false,
        message: result.reason
      });
      return;
    }

    next();
  };
};


async function getUsage(metric: string, orgId: string): Promise<number> {
  switch (metric) {
    case "products":
      return await prisma.product.count({ where: { organizationId: orgId } });

    case "customers":
      return await prisma.customer.count({ where: { organizationId: orgId } });

    case "sales":
      return await prisma.sale.count({ where: { organizationId: orgId } });

    default:
      return 0;
  }
}