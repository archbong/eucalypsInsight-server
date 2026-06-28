import crypto from "crypto";
import { prisma } from "@lib/prisma";
import logger from "@lib/logger";

const REFRESH_TOKEN_BYTES = 48; // 384-bit entropy

// ── Token Generation & Hashing ──────────────────────────

export function generateRefreshToken(): string {
  return crypto.randomBytes(REFRESH_TOKEN_BYTES).toString("hex");
}

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function hashUserAgent(ua: string | undefined): string | null {
  if (!ua) return null;
  return crypto.createHash("sha256").update(ua).digest("hex");
}

export function generateTokenFamily(): string {
  return crypto.randomUUID();
}

// ── Session Creation ────────────────────────────────────

export interface CreateSessionParams {
  userId: string;
  ipAddress?: string;
  userAgent?: string;
  ttlMs?: number;
}

export async function createSession(params: CreateSessionParams) {
  const refreshToken = generateRefreshToken();
  const refreshTokenHash = hashToken(refreshToken);
  const tokenFamily = generateTokenFamily();
  const expiresAt = new Date(
    Date.now() + (params.ttlMs || 7 * 24 * 60 * 60 * 1000),
  );

  const session = await prisma.session.create({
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

// ── Session Rotation (with reuse detection) ─────────────

export interface RotateResult {
  rotated: { session: { userId: string }; refreshToken: string } | null;
  reused: boolean;
  invalid?: boolean;
}

export async function rotateSession(
  oldRefreshTokenHash: string,
  ipAddress?: string,
  userAgent?: string,
): Promise<RotateResult> {
  const existing = await prisma.session.findUnique({
    where: { refreshTokenHash: oldRefreshTokenHash },
  });

  if (!existing) {
    // TOKEN REUSE — possible theft. The hash was not found, meaning:
    // 1. It was already rotated (legitimate user already refreshed), OR
    // 2. It was revoked
    // Either way, a SECOND use of the same token = compromise signal
    logger.warn(
      {
        type: "refresh_token_reuse_detected",
        tokenHashPrefix: oldRefreshTokenHash.substring(0, 12),
      },
      "Refresh token reuse detected — possible session hijacking",
    );

    return { rotated: null, reused: true };
  }

  if (existing.revokedAt || existing.expiresAt < new Date()) {
    return { rotated: null, reused: false, invalid: true };
  }

  // Generate rotation — same family, new hash
  const newRefreshToken = generateRefreshToken();
  const newRefreshTokenHash = hashToken(newRefreshToken);
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

  const [newSession] = await prisma.$transaction([
    prisma.session.create({
      data: {
        refreshTokenHash: newRefreshTokenHash,
        tokenFamily: existing.tokenFamily!,
        userId: existing.userId,
        ipAddress: ipAddress ?? existing.ipAddress,
        userAgentHash: userAgent
          ? hashUserAgent(userAgent)
          : existing.userAgentHash,
        deviceName: userAgent?.substring(0, 200) ?? existing.deviceName,
        expiresAt,
      },
    }),
    prisma.session.update({
      where: { id: existing.id },
      data: {
        rotatedAt: new Date(),
      },
    }),
  ]);

  // Link old → new
  await prisma.session.update({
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

export async function revokeSessionByHash(
  refreshTokenHash: string,
  reason: string,
) {
  await prisma.session.updateMany({
    where: { refreshTokenHash },
    data: { revokedAt: new Date(), revokedReason: reason },
  });
}

export async function revokeAllUserSessions(userId: string, reason: string) {
  await prisma.session.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date(), revokedReason: reason },
  });
}

export async function revokeTokenFamily(tokenFamily: string, reason: string) {
  await prisma.session.updateMany({
    where: { tokenFamily, revokedAt: null },
    data: { revokedAt: new Date(), revokedReason: reason },
  });
}

// ── Legacy Support (Phase 1-2 dual mode) ────────────────

export async function findSessionByLegacyToken(token: string) {
  return prisma.session.findUnique({
    where: { token },
    include: { user: { select: { id: true, email: true, isDeactivated: true } } },
  });
}

export async function deleteLegacySession(token: string) {
  return prisma.session.deleteMany({ where: { token } });
}
