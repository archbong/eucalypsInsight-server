"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const internal_sale_routes_1 = __importDefault(require("./routes/internal.sale.routes"));
const public_sale_routes_1 = __importDefault(require("./routes/public.sale.routes"));
const system_sale_routes_1 = __importDefault(require("./routes/system.sale.routes"));
const router = (0, express_1.Router)();
router.use("/internal", internal_sale_routes_1.default);
router.use("/public", public_sale_routes_1.default);
router.use("/system", system_sale_routes_1.default);
exports.default = router;
