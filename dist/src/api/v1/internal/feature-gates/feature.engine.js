"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.FeatureEngine = void 0;
const industry_registry_1 = require("../industries/industry.registry");
const plan_registry_1 = require("../plans/plan.registry");
class FeatureEngine {
    static check(feature, org) {
        const industry = industry_registry_1.Industries[org.industry];
        const plan = plan_registry_1.Plans[org.plan];
        // 1. Industry restriction
        if (!industry) {
            return {
                allowed: false,
                reason: `Industry '${org.industry}' is not recognised`,
            };
        }
        if (!industry.enabledFeatures.includes(feature)) {
            return {
                allowed: false,
                reason: `Feature '${feature}' is not allowed for industry '${org.industry}'`,
            };
        }
        // 2. Plan restriction
        if (!plan) {
            return {
                allowed: false,
                reason: `Plan '${org.plan}' is not recognised`,
            };
        }
        if (!plan.features[feature]) {
            return {
                allowed: false,
                reason: `Feature '${feature}' is not available on '${org.plan}' plan`,
            };
        }
        return { allowed: true };
    }
}
exports.FeatureEngine = FeatureEngine;
