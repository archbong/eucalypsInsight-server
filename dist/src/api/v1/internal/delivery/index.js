"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authenticate_1 = require("@shared/middleware/authenticate");
const public_delivery_routes_1 = __importDefault(require("./routes/public.delivery.routes"));
const internal_delivery_routes_1 = __importDefault(require("./routes/internal.delivery.routes"));
const system_delivery_routes_1 = __importDefault(require("./routes/system.delivery.routes"));
const router = (0, express_1.Router)();
router.use(authenticate_1.authenticate);
router.use("/delivery", public_delivery_routes_1.default);
router.use("/delivery", internal_delivery_routes_1.default);
router.use("/delivery/system", system_delivery_routes_1.default);
exports.default = router;
