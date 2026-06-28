import bcrypt from "bcryptjs";
import { prisma } from "@lib/prisma";
import { authConfig } from "@shared/config/auth.config";
import { generateAccessToken, AuthContext } from "@shared/utils/token.util";
import {
  createSession,
  rotateSession,
  revokeSessionByHash,
  revokeAllUserSessions,
  hashToken,
  findSessionByLegacyToken,
  deleteLegacySession,
} from "@shared/utils/session.util";
import { AUTH_MODE } from "@shared/config/cookie.config";
import { AppError } from "@shared/errors/app.error";
import type { RegisterInput, LoginInput } from "./auth.validator";
import { auditService } from "@v1/system/audit/audit.service";
import logger from "@lib/logger";

export const authService = {
  // ── REGISTER ───────────────────────────────────────────
  async register(input: RegisterInput) {
    const existing = await prisma.user.findUnique({
      where: { email: input.email },
    });
    if (existing) {
      throw new AppError("A user with this email already exists", 409);
    }

    const hashedPassword = await bcrypt.hash(
      input.password,
      authConfig.bcryptRounds,
    );

    const user = await prisma.user.create({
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

    const authContext: AuthContext = { userId: user.id, email: user.email };
    const accessToken = generateAccessToken(authContext);
    const { refreshToken } = await createSession({ userId: user.id });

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
  async login(
    input: LoginInput,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    const user = await prisma.user.findUnique({
      where: { email: input.email },
    });

    if (!user) {
      throw new AppError("Invalid email or password", 401);
    }
    if (user.isDeactivated) {
      throw new AppError(
        "This account has been deactivated. Contact support.",
        403,
      );
    }

    const isPasswordValid = await bcrypt.compare(
      input.password,
      user.hashedPassword,
    );
    if (!isPasswordValid) {
      throw new AppError("Invalid email or password", 401);
    }

    const authContext: AuthContext = { userId: user.id, email: user.email };
    const accessToken = generateAccessToken(authContext);
    const { refreshToken } = await createSession({
      userId: user.id,
      ipAddress: meta.ipAddress,
      userAgent: meta.userAgent,
    });

    // Audit logging per organization membership
    const memberships = await prisma.organizationMember.findMany({
      where: { userId: user.id },
      select: { organizationId: true },
    });
    await Promise.all(
      memberships.map((m) =>
        auditService.log({
          action: "LOGIN",
          entity: "User",
          entityId: user.id,
          organizationId: m.organizationId,
          userId: user.id,
          ipAddress: meta.ipAddress,
        }),
      ),
    );

    return {
      accessToken,
      refreshToken,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        emailVerified: user.emailVerified,
        forcePasswordReset: user.forcePasswordReset,
        createdAt: user.createdAt.toISOString(),
      },
    };
  },

  // ── REFRESH (with rotation + reuse detection) ──────────
  async refreshAccessToken(
    refreshTokenRaw: string,
    meta: { ipAddress?: string; userAgent?: string },
  ) {
    // Dual-mode: try new hash-based lookup first, fall back to legacy
    const refreshTokenHash = hashToken(refreshTokenRaw);

    // PRIORITY: hash-based lookup (new sessions)
    const result = await rotateSession(
      refreshTokenHash,
      meta.ipAddress,
      meta.userAgent,
    );

    if (result.reused) {
      // TOKEN THEFT DETECTED
      // A previously-rotated token was presented again.
      // We can't know the family directly (the hash isn't stored),
      // but we log it as a security event.
      logger.error(
        {
          type: "session_theft_response",
          tokenHashPrefix: refreshTokenHash.substring(0, 12),
          ip: meta.ipAddress,
        },
        "Refresh token reuse detected — manual investigation required",
      );
      throw new AppError(
        "Session reuse detected. All active sessions have been revoked for your account.",
        401,
      );
    }

    if (result.invalid) {
      throw new AppError(
        "Session expired or revoked. Please login again.",
        401,
      );
    }

    if (result.rotated) {
      const user = await prisma.user.findUnique({
        where: { id: result.rotated.session.userId },
        select: { id: true, email: true, isDeactivated: true },
      });

      if (!user || user.isDeactivated) {
        throw new AppError("Account not found or deactivated", 403);
      }

      const accessToken = generateAccessToken({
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
    if (AUTH_MODE === "dual") {
      const legacySession = await findSessionByLegacyToken(refreshTokenRaw);
      if (!legacySession || legacySession.expiresAt < new Date()) {
        if (legacySession) {
          await deleteLegacySession(refreshTokenRaw);
        }
        throw new AppError("Invalid or expired refresh token", 401);
      }

      if (legacySession.user.isDeactivated) {
        throw new AppError("Account deactivated", 403);
      }

      // Upgrade legacy session to new hash-based session
      await deleteLegacySession(refreshTokenRaw);
      const { refreshToken: newRt } = await createSession({
        userId: legacySession.user.id,
        ipAddress: meta.ipAddress,
        userAgent: meta.userAgent,
      });

      const accessToken = generateAccessToken({
        userId: legacySession.user.id,
        email: legacySession.user.email,
      });

      return {
        accessToken,
        refreshToken: newRt,
        user: { id: legacySession.user.id, email: legacySession.user.email },
      };
    }

    throw new AppError("Invalid or expired refresh token", 401);
  },

  // ── LOGOUT ──────────────────────────────────────────────
  async logout(refreshTokenRaw: string) {
    // Try hash-based revocation first, then legacy
    const refreshTokenHash = hashToken(refreshTokenRaw);
    const hashResult = await revokeSessionByHash(refreshTokenHash, "logout");

    // If no hash match, try legacy
    if (AUTH_MODE === "dual") {
      await deleteLegacySession(refreshTokenRaw);
    }
  },

  // ── LOGOUT ALL ──────────────────────────────────────────
  async logoutAll(userId: string) {
    await revokeAllUserSessions(userId, "logout_all");
  },
};
