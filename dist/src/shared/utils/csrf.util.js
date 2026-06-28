"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateCsrfToken = generateCsrfToken;
exports.validateCsrfToken = validateCsrfToken;
const crypto_1 = __importDefault(require("crypto"));
function generateCsrfToken() {
    return crypto_1.default.randomBytes(32).toString("hex");
}
function validateCsrfToken(cookieValue, headerValue) {
    if (!cookieValue || !headerValue)
        return false;
    // Constant-time comparison to prevent timing attacks
    try {
        return crypto_1.default.timingSafeEqual(Buffer.from(cookieValue), Buffer.from(headerValue));
    }
    catch {
        return false;
    }
}
