"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authController = void 0;
const zod_1 = require("zod");
const auth_service_1 = require("./auth.service");
const auth_recovery_service_1 = require("./auth-recovery.service");
const auth_validator_1 = require("./auth.validator");
const response_1 = require("@shared/http/response");
const zodFieldError_util_1 = require("@shared/utils/zodFieldError.util");
const cookie_config_1 = require("@shared/config/cookie.config");
const csrf_util_1 = require("@shared/utils/csrf.util");
const otpSchema = zod_1.z.object({ email: zod_1.z.email(), otp: zod_1.z.string().min(6) });
function setRefreshCookie(res, token) {
    res.cookie(cookie_config_1.cookieConfig.refreshToken.name, token, {
        httpOnly: cookie_config_1.cookieConfig.refreshToken.httpOnly,
        secure: cookie_config_1.cookieConfig.refreshToken.secure,
        sameSite: cookie_config_1.cookieConfig.refreshToken.sameSite,
        path: cookie_config_1.cookieConfig.refreshToken.path,
        maxAge: cookie_config_1.cookieConfig.refreshToken.maxAge,
    });
}
function setCsrfCookie(res) {
    const token = (0, csrf_util_1.generateCsrfToken)();
    res.cookie(cookie_config_1.cookieConfig.csrfToken.name, token, {
        httpOnly: false,
        secure: cookie_config_1.cookieConfig.csrfToken.secure,
        sameSite: cookie_config_1.cookieConfig.csrfToken.sameSite,
        path: cookie_config_1.cookieConfig.csrfToken.path,
        maxAge: cookie_config_1.cookieConfig.csrfToken.maxAge,
    });
    return token;
}
function clearAuthCookies(res) {
    res.clearCookie(cookie_config_1.cookieConfig.refreshToken.name, {
        path: cookie_config_1.cookieConfig.refreshToken.path,
    });
    res.clearCookie(cookie_config_1.cookieConfig.csrfToken.name, {
        path: cookie_config_1.cookieConfig.csrfToken.path,
    });
}
function getRefreshToken(req) {
    // Priority: HttpOnly cookie (new flow), then body (legacy Phase 1-2)
    return (req.cookies?.[cookie_config_1.cookieConfig.refreshToken.name] ||
        req.body?.refreshToken ||
        null);
}
exports.authController = {
    async register(req, res, next) {
        try {
            const r = auth_validator_1.registerSchema.safeParse(req.body);
            if (!r.success)
                return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(r));
            const u = await auth_service_1.authService.register(r.data);
            setRefreshCookie(res, u.refreshToken);
            setCsrfCookie(res);
            return response_1.HttpResponse.created(res, {
                accessToken: u.accessToken,
                user: u.user,
            });
        }
        catch (e) {
            next(e);
        }
    },
    async login(req, res, next) {
        try {
            const r = auth_validator_1.loginSchema.safeParse(req.body);
            if (!r.success)
                return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(r));
            const d = await auth_service_1.authService.login(r.data, {
                ipAddress: req.ip,
                userAgent: req.headers["user-agent"],
            });
            setRefreshCookie(res, d.refreshToken);
            setCsrfCookie(res);
            return response_1.HttpResponse.success(res, {
                accessToken: d.accessToken,
                user: d.user,
            });
        }
        catch (e) {
            next(e);
        }
    },
    async refresh(req, res, next) {
        try {
            const refreshToken = getRefreshToken(req);
            if (!refreshToken) {
                return response_1.HttpResponse.unauthorized(res, "No refresh token provided");
            }
            const d = await auth_service_1.authService.refreshAccessToken(refreshToken, {
                ipAddress: req.ip,
                userAgent: req.headers["user-agent"],
            });
            setRefreshCookie(res, d.refreshToken);
            setCsrfCookie(res);
            return response_1.HttpResponse.success(res, {
                accessToken: d.accessToken,
                ...(d.user ? { user: d.user } : {}),
            });
        }
        catch (e) {
            next(e);
        }
    },
    async logout(req, res, next) {
        try {
            const refreshToken = getRefreshToken(req);
            if (refreshToken) {
                await auth_service_1.authService.logout(refreshToken);
            }
            clearAuthCookies(res);
            return response_1.HttpResponse.success(res, { message: "Logged out" });
        }
        catch (e) {
            next(e);
        }
    },
    // ── Password Recovery (unchanged) ──────────────────────
    async forgotPassword(req, res, next) {
        try {
            const r = auth_validator_1.forgotPasswordSchema.safeParse(req.body);
            if (!r.success)
                return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(r));
            const d = await auth_recovery_service_1.authRecoveryService.forgotPassword(r.data.email);
            return response_1.HttpResponse.success(res, d);
        }
        catch (e) {
            next(e);
        }
    },
    async resetPassword(req, res, next) {
        try {
            const r = auth_validator_1.resetPasswordSchema.safeParse(req.body);
            if (!r.success)
                return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(r));
            const d = await auth_recovery_service_1.authRecoveryService.resetPassword(r.data.token, r.data.password);
            return response_1.HttpResponse.success(res, d);
        }
        catch (e) {
            next(e);
        }
    },
    async changePassword(req, res, next) {
        try {
            const r = auth_validator_1.changePasswordSchema.safeParse(req.body);
            if (!r.success)
                return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(r));
            const d = await auth_recovery_service_1.authRecoveryService.changePassword(req.auth.userId, r.data.currentPassword, r.data.newPassword);
            return response_1.HttpResponse.success(res, d);
        }
        catch (e) {
            next(e);
        }
    },
    // ── Email Verification (unchanged) ─────────────────────
    async sendVerification(req, res, next) {
        try {
            const d = await auth_recovery_service_1.authRecoveryService.sendVerificationEmail(req.auth.userId);
            return response_1.HttpResponse.success(res, d);
        }
        catch (e) {
            next(e);
        }
    },
    async verifyEmail(req, res, next) {
        try {
            const r = auth_validator_1.verifyEmailSchema.safeParse(req.body);
            if (!r.success)
                return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(r));
            const d = await auth_recovery_service_1.authRecoveryService.verifyEmail(r.data.token);
            return response_1.HttpResponse.success(res, d);
        }
        catch (e) {
            next(e);
        }
    },
    async sendOtp(req, res, next) {
        try {
            const r = auth_validator_1.forgotPasswordSchema.safeParse(req.body);
            if (!r.success)
                return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(r));
            const d = await auth_recovery_service_1.authRecoveryService.sendOtp(r.data.email);
            return response_1.HttpResponse.success(res, d);
        }
        catch (e) {
            next(e);
        }
    },
    async verifyOtp(req, res, next) {
        try {
            const r = otpSchema.safeParse(req.body);
            if (!r.success)
                return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(r));
            const d = await auth_recovery_service_1.authRecoveryService.verifyOtp(r.data.email, r.data.otp);
            return response_1.HttpResponse.success(res, d);
        }
        catch (e) {
            next(e);
        }
    },
    async updateEmail(req, res, next) {
        try {
            const r = auth_validator_1.updateEmailSchema.safeParse(req.body);
            if (!r.success)
                return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(r));
            const d = await auth_recovery_service_1.authRecoveryService.updateEmail(req.auth.userId, r.data.email, r.data.password);
            return response_1.HttpResponse.success(res, d);
        }
        catch (e) {
            next(e);
        }
    },
    async deactivateAccount(req, res, next) {
        try {
            const r = auth_validator_1.deactivateAccountSchema.safeParse(req.body);
            if (!r.success)
                return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(r));
            const d = await auth_recovery_service_1.authRecoveryService.deactivateAccount(req.auth.userId, r.data.password);
            return response_1.HttpResponse.success(res, d);
        }
        catch (e) {
            next(e);
        }
    },
};
