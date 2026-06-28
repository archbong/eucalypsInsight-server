"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authenticate_1 = require("@shared/middleware/authenticate");
const public_inventory_routes_1 = __importDefault(require("./routes/public.inventory.routes"));
const internal_inventory_routes_1 = __importDefault(require("./routes/internal.inventory.routes"));
const system_inventory_routes_1 = __importDefault(require("./routes/system.inventory.routes"));
const router = (0, express_1.Router)();
router.use(authenticate_1.authenticate);
router.use("/inventory", public_inventory_routes_1.default);
router.use("/inventory", internal_inventory_routes_1.default);
router.use("/inventory/system", system_inventory_routes_1.default);
exports.default = router;
