import { Request, Response, NextFunction } from "express";
import { Feature } from "./features.types";
import { FeatureEngine } from "./feature.engine";

export const requireFeature = (feature: Feature) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    const org = req.org;

    if (!org) {
      res.status(401).json({
        success: false,
        message: "Organization context missing"
      });
      return;
    }

    const result = FeatureEngine.check(feature, {
      industry: org.industry,
      plan: org.plan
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