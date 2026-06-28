"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.industriesController = void 0;
const response_1 = require("@shared/http/response");
const industry_config_1 = require("@shared/config/industry.config");
exports.industriesController = {
    // List all available industries
    async listIndustries(_req, res, next) {
        try {
            const configs = Object.values(industry_config_1.industryConfigs);
            const industries = configs.map(({ id, label, description, enabledModules, suggestedRoles }) => ({
                id,
                label,
                description,
                moduleCount: enabledModules.length,
                suggestedRoles: suggestedRoles.map((role) => ({
                    key: role.key,
                    label: role.label,
                })),
            }));
            return response_1.HttpResponse.success(res, industries);
        }
        catch (err) {
            next(err);
        }
    },
    // Get industry-specific configuration
    async getIndustryConfig(req, res, next) {
        try {
            const industry = req.params.industry;
            const config = (0, industry_config_1.getIndustryConfig)(industry);
            return response_1.HttpResponse.success(res, config);
        }
        catch (err) {
            next(err);
        }
    },
    // Get industry terminology (for UI label customization)
    async getTerminology(req, res, next) {
        try {
            const org = req.org;
            const industry = org.industry || "general";
            const config = (0, industry_config_1.getIndustryConfig)(industry);
            return response_1.HttpResponse.success(res, {
                industry,
                label: config.label,
                terminology: config.terminology,
                enabledModules: config.enabledModules,
            });
        }
        catch (err) {
            next(err);
        }
    },
};
