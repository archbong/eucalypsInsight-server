"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireProductPermission = void 0;
const product_policy_1 = require("@v1/public/product/routes/product.policy");
const requireProductPermission = (action) => {
    return (req, res, next) => {
        const member = req.member;
        if (!member) {
            return res.status(403).json({
                success: false,
                message: "No membership found",
            });
        }
        const allowed = action === "create"
            ? product_policy_1.productPolicy.canCreateProducts(req)
            : action === "update"
                ? product_policy_1.productPolicy.canUpdateProducts(req)
                : product_policy_1.productPolicy.canDeleteProducts(req);
        if (!allowed) {
            return res.status(403).json({
                success: false,
                message: "Forbidden (product policy)",
            });
        }
        next();
    };
};
exports.requireProductPermission = requireProductPermission;
