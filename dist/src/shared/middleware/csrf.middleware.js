"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.csrfProtection = csrfProtection;
const csrf_util_1 = require("@shared/utils/csrf.util");
const cookie_config_1 = require("@shared/config/cookie.config");
const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);
// Public auth endpoints don't need CSRF — no session exists yet
const CSRF_EXEMPT_PATHS = new Set([
    "/api/v1/system/auth/login",
    "/api/v1/system/auth/register",
    "/api/v1/system/auth/refresh",
    "/api/v1/system/auth/logout",
    "/api/v1/system/auth/forgot-password",
    "/api/v1/system/auth/reset-password",
    "/api/v1/system/auth/verify-email",
    "/api/v1/system/auth/send-otp",
    "/api/v1/system/auth/verify-otp",
]);
function isExempt(req) {
    return CSRF_EXEMPT_PATHS.has(req.path);
}
function csrfProtection(req, res, next) {
    // Auth endpoints are exempt — no session to protect yet
    if (isExempt(req)) {
        return next();
    }
    // On any safe method, ensure a CSRF cookie exists for future POSTs
    if (SAFE_METHODS.has(req.method)) {
        if (!req.cookies?.[cookie_config_1.cookieConfig.csrfToken.name]) {
            const token = (0, csrf_util_1.generateCsrfToken)();
            res.cookie(cookie_config_1.cookieConfig.csrfToken.name, token, {
                httpOnly: false, // JS must read this
                secure: cookie_config_1.cookieConfig.csrfToken.secure,
                sameSite: cookie_config_1.cookieConfig.csrfToken.sameSite,
                path: cookie_config_1.cookieConfig.csrfToken.path,
                maxAge: cookie_config_1.cookieConfig.csrfToken.maxAge,
            });
        }
        return next();
    }
    // For mutating methods, validate CSRF token
    const cookieToken = req.cookies?.[cookie_config_1.cookieConfig.csrfToken.name];
    const headerToken = req.headers["x-csrf-token"];
    if (!(0, csrf_util_1.validateCsrfToken)(cookieToken, headerToken)) {
        res.status(403).json({
            success: false,
            message: "CSRF token validation failed",
            code: "CSRF_INVALID",
        });
        return;
    }
    next();
}
