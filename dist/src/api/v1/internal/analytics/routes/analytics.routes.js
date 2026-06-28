"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const public_analytics_routes_1 = __importDefault(require("./public.analytics.routes"));
const system_analytics_routes_1 = __importDefault(require("./system.analytics.routes"));
const internal_analytics_routes_1 = __importDefault(require("./internal.analytics.routes"));
const router = (0, express_1.Router)();
/**
 * Module entry point
 * Mounts all analytics route groups
 */
// Public analytics (API key or limited access)
router.use("/public", public_analytics_routes_1.default);
// Internal (JWT + org context)
router.use("/internal", internal_analytics_routes_1.default);
// System-level (platform admin only)
router.use("/system", system_analytics_routes_1.default);
exports.default = router;
