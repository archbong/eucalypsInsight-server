"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateRefreshToken = generateRefreshToken;
exports.hashToken = hashToken;
exports.hashUserAgent = hashUserAgent;
exports.generateTokenFamily = generateTokenFamily;
exports.createSession = createSession;
exports.rotateSession = rotateSession;
exports.revokeSessionByHash = revokeSessionByHash;
exports.revokeAllUserSessions = revokeAllUserSessions;
exports.revokeTokenFamily = revokeTokenFamily;
exports.findSessionByLegacyToken = findSessionByLegacyToken;
exports.deleteLegacySession = deleteLegacySession;
const crypto_1 = __importDefault(require("crypto"));
const prisma_1 = require("@lib/prisma");
const logger_1 = __importDefault(require("@lib/logger"));
const REFRESH_TOKEN_BYTES = 48; // 384-bit entropy
// ── Token Generation & Hashing ──────────────────────────
function generateRefreshToken() {
    return crypto_1.default.randomBytes(REFRESH_TOKEN_BYTES).toString("hex");
}
function hashToken(token) {
    return crypto_1.default.createHash("sha256").update(token).digest("hex");
}
function hashUserAgent(ua) {
    if (!ua)
        return null;
    return crypto_1.default.createHash("sha256").update(ua).digest("hex");
}
function generateTokenFamily() {
    return crypto_1.default.randomUUID();
}
async function createSession(params) {
    const refreshToken = generateRefreshToken();
    const refreshTokenHash = hashToken(refreshToken);
    const tokenFamily = generateTokenFamily();
    const expiresAt = new Date(Date.now() + (params.ttlMs || 7 * 24 * 60 * 60 * 1000));
    const session = await prisma_1.prisma.session.create({
        data: {
            refreshTokenHash,
            tokenFamily,
            userId: params.userId,
            ipAddress: params.ipAddress,
            userAgentHash: hashUserAgent(params.userAgent),
            deviceName: params.userAgent
                ? params.userAgent.substring(0, 200)
                : null,
            expiresAt,
        },
    });
    return { session, refreshToken, refreshTokenHash, tokenFamily };
}
async function rotateSession(oldRefreshTokenHash, ipAddress, userAgent) {
    const existing = await prisma_1.prisma.session.findUnique({
        where: { refreshTokenHash: oldRefreshTokenHash },
    });
    if (!existing) {
        // TOKEN REUSE — possible theft. The hash was not found, meaning:
        // 1. It was already rotated (legitimate user already refreshed), OR
        // 2. It was revoked
        // Either way, a SECOND use of the same token = compromise signal
        logger_1.default.warn({
            type: "refresh_token_reuse_detected",
            tokenHashPrefix: oldRefreshTokenHash.substring(0, 12),
        }, "Refresh token reuse detected — possible session hijacking");
        return { rotated: null, reused: true };
    }
    if (existing.revokedAt || existing.expiresAt < new Date()) {
        return { rotated: null, reused: false, invalid: true };
    }
    // Generate rotation — same family, new hash
    const newRefreshToken = generateRefreshToken();
    const newRefreshTokenHash = hashToken(newRefreshToken);
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    const [newSession] = await prisma_1.prisma.$transaction([
        prisma_1.prisma.session.create({
            data: {
                refreshTokenHash: newRefreshTokenHash,
                tokenFamily: existing.tokenFamily,
                userId: existing.userId,
                ipAddress: ipAddress ?? existing.ipAddress,
                userAgentHash: userAgent
                    ? hashUserAgent(userAgent)
                    : existing.userAgentHash,
                deviceName: userAgent?.substring(0, 200) ?? existing.deviceName,
                expiresAt,
            },
        }),
        prisma_1.prisma.session.update({
            where: { id: existing.id },
            data: {
                rotatedAt: new Date(),
            },
        }),
    ]);
    // Link old → new
    await prisma_1.prisma.session.update({
        where: { id: existing.id },
        data: { replacedById: newSession.id },
    });
    return {
        rotated: {
            session: { userId: newSession.userId },
            refreshToken: newRefreshToken,
        },
        reused: false,
    };
}
// ── Session Revocation ──────────────────────────────────
async function revokeSessionByHash(refreshTokenHash, reason) {
    await prisma_1.prisma.session.updateMany({
        where: { refreshTokenHash },
        data: { revokedAt: new Date(), revokedReason: reason },
    });
}
async function revokeAllUserSessions(userId, reason) {
    await prisma_1.prisma.session.updateMany({
        where: { userId, revokedAt: null },
        data: { revokedAt: new Date(), revokedReason: reason },
    });
}
async function revokeTokenFamily(tokenFamily, reason) {
    await prisma_1.prisma.session.updateMany({
        where: { tokenFamily, revokedAt: null },
        data: { revokedAt: new Date(), revokedReason: reason },
    });
}
// ── Legacy Support (Phase 1-2 dual mode) ────────────────
async function findSessionByLegacyToken(token) {
    return prisma_1.prisma.session.findUnique({
        where: { token },
        include: { user: { select: { id: true, email: true, isDeactivated: true } } },
    });
}
async function deleteLegacySession(token) {
    return prisma_1.prisma.session.deleteMany({ where: { token } });
}
