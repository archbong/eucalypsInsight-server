"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireUsageLimit = void 0;
const usage_engine_1 = require("./usage.engine");
const prisma_1 = require("@lib/prisma");
const requireUsageLimit = (metric) => {
    return async (req, res, next) => {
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
        const result = usage_engine_1.UsageEngine.check(metric, usage, {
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
exports.requireUsageLimit = requireUsageLimit;
async function getUsage(metric, orgId) {
    switch (metric) {
        case "products":
            return await prisma_1.prisma.product.count({ where: { organizationId: orgId } });
        case "customers":
            return await prisma_1.prisma.customer.count({ where: { organizationId: orgId } });
        case "sales":
            return await prisma_1.prisma.sale.count({ where: { organizationId: orgId } });
        default:
            return 0;
    }
}
