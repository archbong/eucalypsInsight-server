"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authService = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma_1 = require("@lib/prisma");
const auth_config_1 = require("@shared/config/auth.config");
const token_util_1 = require("@shared/utils/token.util");
const session_util_1 = require("@shared/utils/session.util");
const cookie_config_1 = require("@shared/config/cookie.config");
const app_error_1 = require("@shared/errors/app.error");
const audit_service_1 = require("@v1/system/audit/audit.service");
const logger_1 = __importDefault(require("@lib/logger"));
exports.authService = {
    // ── REGISTER ───────────────────────────────────────────
    async register(input) {
        const existing = await prisma_1.prisma.user.findUnique({
            where: { email: input.email },
        });
        if (existing) {
            throw new app_error_1.AppError("A user with this email already exists", 409);
        }
        const hashedPassword = await bcryptjs_1.default.hash(input.password, auth_config_1.authConfig.bcryptRounds);
        const user = await prisma_1.prisma.user.create({
            data: {
                firstName: input.firstName,
                lastName: input.lastName,
                email: input.email,
                hashedPassword,
            },
            select: {
                id: true,
                email: true,
                firstName: true,
                lastName: true,
                emailVerified: true,
                createdAt: true,
            },
        });
        const authContext = { userId: user.id, email: user.email };
        const accessToken = (0, token_util_1.generateAccessToken)(authContext);
        const { refreshToken } = await (0, session_util_1.createSession)({ userId: user.id });
        return {
            accessToken,
            refreshToken, // Phase 1-2: returned in body; set as cookie by controller
            user: {
                id: user.id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                emailVerified: user.emailVerified,
                createdAt: user.createdAt.toISOString(),
            },
        };
    },
    // ── LOGIN ──────────────────────────────────────────────
    async login(input, meta) {
        const user = await prisma_1.prisma.user.findUnique({
            where: { email: input.email },
        });
        if (!user) {
            throw new app_error_1.AppError("Invalid email or password", 401);
        }
        if (user.isDeactivated) {
            throw new app_error_1.AppError("This account has been deactivated. Contact support.", 403);
        }
        const isPasswordValid = await bcryptjs_1.default.compare(input.password, user.hashedPassword);
        if (!isPasswordValid) {
            throw new app_error_1.AppError("Invalid email or password", 401);
        }
        const authContext = { userId: user.id, email: user.email };
        const accessToken = (0, token_util_1.generateAccessToken)(authContext);
        const { refreshToken } = await (0, session_util_1.createSession)({
            userId: user.id,
            ipAddress: meta.ipAddress,
            userAgent: meta.userAgent,
        });
        // Audit logging per organization membership
        const memberships = await prisma_1.prisma.organizationMember.findMany({
            where: { userId: user.id },
            select: { organizationId: true },
        });
        await Promise.all(memberships.map((m) => audit_service_1.auditService.log({
            action: "LOGIN",
            entity: "User",
            entityId: user.id,
            organizationId: m.organizationId,
            userId: user.id,
            ipAddress: meta.ipAddress,
        })));
        return {
            accessToken,
            refreshToken, // Phase 1-2: returned in body; set as cookie by controller
            user: {
                id: user.id,
                email: user.email,
                firstName: user.firstName,
                lastName: user.lastName,
                emailVerified: user.emailVerified,
                createdAt: user.createdAt.toISOString(),
            },
        };
    },
    // ── REFRESH (with rotation + reuse detection) ──────────
    async refreshAccessToken(refreshTokenRaw, meta) {
        // Dual-mode: try new hash-based lookup first, fall back to legacy
        const refreshTokenHash = (0, session_util_1.hashToken)(refreshTokenRaw);
        // PRIORITY: hash-based lookup (new sessions)
        const result = await (0, session_util_1.rotateSession)(refreshTokenHash, meta.ipAddress, meta.userAgent);
        if (result.reused) {
            // TOKEN THEFT DETECTED
            // A previously-rotated token was presented again.
            // We can't know the family directly (the hash isn't stored),
            // but we log it as a security event.
            logger_1.default.error({
                type: "session_theft_response",
                tokenHashPrefix: refreshTokenHash.substring(0, 12),
                ip: meta.ipAddress,
            }, "Refresh token reuse detected — manual investigation required");
            throw new app_error_1.AppError("Session reuse detected. All active sessions have been revoked for your account.", 401);
        }
        if (result.invalid) {
            throw new app_error_1.AppError("Session expired or revoked. Please login again.", 401);
        }
        if (result.rotated) {
            const user = await prisma_1.prisma.user.findUnique({
                where: { id: result.rotated.session.userId },
                select: { id: true, email: true, isDeactivated: true },
            });
            if (!user || user.isDeactivated) {
                throw new app_error_1.AppError("Account not found or deactivated", 403);
            }
            const accessToken = (0, token_util_1.generateAccessToken)({
                userId: user.id,
                email: user.email,
            });
            return {
                accessToken,
                refreshToken: result.rotated.refreshToken,
                user: { id: user.id, email: user.email },
            };
        }
        // FALLBACK: legacy token lookup (Phase 1-2 dual mode)
        if (cookie_config_1.AUTH_MODE === "dual") {
            const legacySession = await (0, session_util_1.findSessionByLegacyToken)(refreshTokenRaw);
            if (!legacySession || legacySession.expiresAt < new Date()) {
                if (legacySession) {
                    await (0, session_util_1.deleteLegacySession)(refreshTokenRaw);
                }
                throw new app_error_1.AppError("Invalid or expired refresh token", 401);
            }
            if (legacySession.user.isDeactivated) {
                throw new app_error_1.AppError("Account deactivated", 403);
            }
            // Upgrade legacy session to new hash-based session
            await (0, session_util_1.deleteLegacySession)(refreshTokenRaw);
            const { refreshToken: newRt } = await (0, session_util_1.createSession)({
                userId: legacySession.user.id,
                ipAddress: meta.ipAddress,
                userAgent: meta.userAgent,
            });
            const accessToken = (0, token_util_1.generateAccessToken)({
                userId: legacySession.user.id,
                email: legacySession.user.email,
            });
            return {
                accessToken,
                refreshToken: newRt,
                user: { id: legacySession.user.id, email: legacySession.user.email },
            };
        }
        throw new app_error_1.AppError("Invalid or expired refresh token", 401);
    },
    // ── LOGOUT ──────────────────────────────────────────────
    async logout(refreshTokenRaw) {
        // Try hash-based revocation first, then legacy
        const refreshTokenHash = (0, session_util_1.hashToken)(refreshTokenRaw);
        const hashResult = await (0, session_util_1.revokeSessionByHash)(refreshTokenHash, "logout");
        // If no hash match, try legacy
        if (cookie_config_1.AUTH_MODE === "dual") {
            await (0, session_util_1.deleteLegacySession)(refreshTokenRaw);
        }
    },
    // ── LOGOUT ALL ──────────────────────────────────────────
    async logoutAll(userId) {
        await (0, session_util_1.revokeAllUserSessions)(userId, "logout_all");
    },
};
