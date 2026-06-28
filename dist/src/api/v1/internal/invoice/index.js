"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authenticate_1 = require("@shared/middleware/authenticate");
const public_invoice_routes_1 = __importDefault(require("./routes/public.invoice.routes"));
const internal_invoice_routes_1 = __importDefault(require("./routes/internal.invoice.routes"));
const system_invoice_routes_1 = __importDefault(require("./routes/system.invoice.routes"));
const router = (0, express_1.Router)();
router.use(authenticate_1.authenticate);
router.use("/invoice", public_invoice_routes_1.default);
router.use("/invoice", internal_invoice_routes_1.default);
router.use("/invoice/system", system_invoice_routes_1.default);
exports.default = router;
