import { Request, Response, NextFunction } from "express";
import { validateCsrfToken, generateCsrfToken } from "@shared/utils/csrf.util";
import { cookieConfig } from "@shared/config/cookie.config";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

// Paths exempt from CSRF — no session exists yet at these endpoints
const EXEMPT_PREFIXES = [
  "/login",
  "/register",
  "/refresh",
  "/logout",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/send-otp",
  "/verify-otp",
  "/csrf-token",
];

function isExempt(req: Request): boolean {
  const fullPath = req.baseUrl + req.path;
  return EXEMPT_PREFIXES.some((p) => fullPath.endsWith(p));
}

export function csrfProtection(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  if (isExempt(req)) {
    return next();
  }

  if (SAFE_METHODS.has(req.method)) {
    if (!req.cookies?.[cookieConfig.csrfToken.name]) {
      res.cookie(cookieConfig.csrfToken.name, generateCsrfToken(), {
        httpOnly: false,
        secure: cookieConfig.csrfToken.secure,
        sameSite: cookieConfig.csrfToken.sameSite,
        path: cookieConfig.csrfToken.path,
        maxAge: cookieConfig.csrfToken.maxAge,
      });
    }
    return next();
  }

  const cookieToken = req.cookies?.[cookieConfig.csrfToken.name];
  const headerToken = req.headers["x-csrf-token"] as string | undefined;

  if (!validateCsrfToken(cookieToken, headerToken)) {
    res.status(403).json({
      success: false,
      message: "CSRF token validation failed",
      code: "CSRF_INVALID",
    });
    return;
  }

  next();
}
