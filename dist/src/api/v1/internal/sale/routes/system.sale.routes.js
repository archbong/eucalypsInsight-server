"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authenticate_1 = require("@shared/middleware/authenticate");
const router = (0, express_1.Router)();
router.use(authenticate_1.authenticate);
// future:
// - cross-org sales intelligence
// - fraud detection
// - platform metrics
exports.default = router;
