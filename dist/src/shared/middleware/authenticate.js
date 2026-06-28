"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticate = void 0;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const token_util_1 = require("@shared/utils/token.util");
const authenticate = (req, res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
        res.status(401).json({
            success: false,
            message: "Authentication required",
            code: "UNAUTHORIZED",
        });
        return;
    }
    const token = authHeader.split(" ")[1];
    try {
        const payload = (0, token_util_1.verifyAccessToken)(token);
        // Attach MINIMAL identity to request.
        // Role, organizationId, permissions are resolved from DB per-request.
        req.auth = {
            userId: payload.sub,
            email: payload.email,
        };
        next();
    }
    catch (err) {
        const isExpired = err instanceof jsonwebtoken_1.default.TokenExpiredError;
        res.status(401).json({
            success: false,
            message: isExpired ? "Access token expired" : "Invalid access token",
            code: isExpired ? "TOKEN_EXPIRED" : "TOKEN_INVALID",
        });
    }
};
exports.authenticate = authenticate;
