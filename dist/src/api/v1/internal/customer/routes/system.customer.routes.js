"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authenticate_1 = require("@shared/middleware/authenticate");
const router = (0, express_1.Router)();
router.use(authenticate_1.authenticate);
// reserved for platform-level customer intelligence later
// (cross-org analytics, fraud detection, etc.)
exports.default = router;
