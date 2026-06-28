import { Request, Response, NextFunction } from "express";
import { HttpResponse } from "@shared/http/response";
import {
  industryConfigs,
  getIndustryConfig,
} from "@shared/config/industry.config";

export const industriesController = {
  // List all available industries
  async listIndustries(_req: Request, res: Response, next: NextFunction) {
    try {
      const configs = Object.values(industryConfigs);
      const industries = configs.map(
        ({ id, label, description, enabledModules, suggestedRoles }) => ({
          id,
          label,
          description,
          moduleCount: enabledModules.length,
          suggestedRoles: suggestedRoles.map((role) => ({
            key: role.key,
            label: role.label,
          })),
        }),
      );

      return HttpResponse.success(res, industries);
    } catch (err) {
      next(err);
    }
  },

  // Get industry-specific configuration
  async getIndustryConfig(req: Request, res: Response, next: NextFunction) {
    try {
      const industry = req.params.industry as string;
      const config = getIndustryConfig(industry);

      return HttpResponse.success(res, config);
    } catch (err) {
      next(err);
    }
  },

  // Get industry terminology (for UI label customization)
  async getTerminology(req: Request, res: Response, next: NextFunction) {
    try {
      const org = req.org!;
      const industry = org.industry || "general";
      const config = getIndustryConfig(industry);

      return HttpResponse.success(res, {
        industry,
        label: config.label,
        terminology: config.terminology,
        enabledModules: config.enabledModules,
      });
    } catch (err) {
      next(err);
    }
  },
};
