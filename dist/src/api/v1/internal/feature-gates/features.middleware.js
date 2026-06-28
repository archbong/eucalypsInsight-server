"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireFeature = void 0;
const feature_engine_1 = require("./feature.engine");
const requireFeature = (feature) => {
    return (req, res, next) => {
        const org = req.org;
        if (!org) {
            res.status(401).json({
                success: false,
                message: "Organization context missing"
            });
            return;
        }
        const result = feature_engine_1.FeatureEngine.check(feature, {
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
exports.requireFeature = requireFeature;
