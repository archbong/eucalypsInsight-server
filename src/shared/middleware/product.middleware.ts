import { Request, Response, NextFunction } from "express";
import { productPolicy } from "@v1/public/product/routes/product.policy";

export const requireProductPermission = (
  action: "create" | "update" | "delete",
) => {
  return (req: Request, res: Response, next: NextFunction) => {
    const member = req.member;

    if (!member) {
      return res.status(403).json({
        success: false,
        message: "No membership found",
      });
    }

    const allowed =
      action === "create"
        ? productPolicy.canCreateProducts(req)
        : action === "update"
          ? productPolicy.canUpdateProducts(req)
          : productPolicy.canDeleteProducts(req);

    if (!allowed) {
      return res.status(403).json({
        success: false,
        message: "Forbidden (product policy)",
      });
    }

    next();
  };
};
