import jwt from "jsonwebtoken";
import crypto from "crypto";
import { authConfig } from "@shared/config/auth.config";

// ── Minimal JWT Payload ──────────────────────────────────
// Role, organizationId, and permissions are resolved from DB,
// NEVER trusted from the JWT.

export interface AccessTokenPayload {
  sub: string; // userId
  email: string;
  jti: string; // unique token ID (enables future revocation registry)
  iat: number;
  exp: number;
}

export interface AuthContext {
  userId: string;
  email: string;
}

export function generateAccessToken(context: AuthContext): string {
  return jwt.sign(
    {
      sub: context.userId,
      email: context.email,
      jti: crypto.randomUUID(),
    },
    authConfig.accessTokenSecret,
    {
      expiresIn: authConfig.accessTokenExpiresIn,
    } as jwt.SignOptions,
  );
}

export function verifyAccessToken(token: string): AccessTokenPayload {
  return jwt.verify(token, authConfig.accessTokenSecret) as AccessTokenPayload;
}
