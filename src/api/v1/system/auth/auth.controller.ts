import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { authService } from "./auth.service";
import { authRecoveryService } from "./auth-recovery.service";
import {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  changePasswordSchema,
  verifyEmailSchema,
  updateEmailSchema,
  deactivateAccountSchema,
} from "./auth.validator";
import { HttpResponse } from "@shared/http/response";
import { zodFieldError } from "@shared/utils/zodFieldError.util";
import { cookieConfig } from "@shared/config/cookie.config";
import { generateCsrfToken } from "@shared/utils/csrf.util";

const otpSchema = z.object({ email: z.email(), otp: z.string().min(6) });

function setRefreshCookie(res: Response, token: string) {
  res.cookie(cookieConfig.refreshToken.name, token, {
    httpOnly: cookieConfig.refreshToken.httpOnly,
    secure: cookieConfig.refreshToken.secure,
    sameSite: cookieConfig.refreshToken.sameSite,
    path: cookieConfig.refreshToken.path,
    maxAge: cookieConfig.refreshToken.maxAge,
  });
}

function setCsrfCookie(res: Response) {
  const token = generateCsrfToken();
  res.cookie(cookieConfig.csrfToken.name, token, {
    httpOnly: false,
    secure: cookieConfig.csrfToken.secure,
    sameSite: cookieConfig.csrfToken.sameSite,
    path: cookieConfig.csrfToken.path,
    maxAge: cookieConfig.csrfToken.maxAge,
  });
  return token;
}

function clearAuthCookies(res: Response) {
  res.clearCookie(cookieConfig.refreshToken.name, {
    path: cookieConfig.refreshToken.path,
  });
  res.clearCookie(cookieConfig.csrfToken.name, {
    path: cookieConfig.csrfToken.path,
  });
}

function getRefreshToken(req: Request): string | null {
  // Priority: HttpOnly cookie (new flow), then body (legacy Phase 1-2)
  return (
    req.cookies?.[cookieConfig.refreshToken.name] ||
    req.body?.refreshToken ||
    null
  );
}

export const authController = {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const r = registerSchema.safeParse(req.body);
      if (!r.success)
        return HttpResponse.badRequest(
          res,
          "Invalid request body",
          zodFieldError(r),
        );
      const u = await authService.register(r.data);
      console.log('Register controller user: ', u)
      setRefreshCookie(res, u.refreshToken);
      const csrfToken = setCsrfCookie(res);
      console.log('Register controller token: ', csrfToken)

      return HttpResponse.created(res, {
        csrfToken,
        accessToken: u.accessToken,
        user: u.user,
      });
    } catch (e) {
      next(e);
      console.log(`Register Controller: ${e}`)
    }
  },

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const r = loginSchema.safeParse(req.body);
      if (!r.success)
        return HttpResponse.badRequest(
          res,
          "Invalid request body",
          zodFieldError(r),
        );
      const d = await authService.login(r.data, {
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      });
      console.log(`Login info: ${JSON.stringify(d)}`)
      setRefreshCookie(res, d.refreshToken);
      const csrfToken = setCsrfCookie(res);
      return HttpResponse.success(res, {
        csrfToken,
        accessToken: d.accessToken,
        user: d.user,
      });
    } catch (e) {
      next(e);
      console.log('Login controller: ', e)
    }
  },

  async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const refreshToken = getRefreshToken(req);
      console.log(`Refresh token: ${refreshToken}`)
      if (!refreshToken) {
        return HttpResponse.unauthorized(res, "No refresh token provided");
      }

      const d = await authService.refreshAccessToken(refreshToken, {
        ipAddress: req.ip,
        userAgent: req.headers["user-agent"],
      });

      setRefreshCookie(res, d.refreshToken);
      const csrfToken = setCsrfCookie(res);
      return HttpResponse.success(res, {
        csrfToken,
        accessToken: d.accessToken,
        ...(d.user ? { user: d.user } : {}),
      });
    } catch (e) {
      next(e);
    }
  },

  async logout(req: Request, res: Response, next: NextFunction) {
    try {
      const refreshToken = getRefreshToken(req);
      if (refreshToken) {
        await authService.logout(refreshToken);
      }
      clearAuthCookies(res);
      return HttpResponse.success(res, { message: "Logged out" });
    } catch (e) {
      next(e);
    }
  },

  // ── Password Recovery (unchanged) ──────────────────────
  async forgotPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const r = forgotPasswordSchema.safeParse(req.body);
      if (!r.success)
        return HttpResponse.badRequest(
          res,
          "Invalid request body",
          zodFieldError(r),
        );
      const d = await authRecoveryService.forgotPassword(r.data.email);
      return HttpResponse.success(res, d);
    } catch (e) {
      next(e);
    }
  },
  async resetPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const r = resetPasswordSchema.safeParse(req.body);
      if (!r.success)
        return HttpResponse.badRequest(
          res,
          "Invalid request body",
          zodFieldError(r),
        );
      const d = await authRecoveryService.resetPassword(
        r.data.token,
        r.data.password,
      );
      return HttpResponse.success(res, d);
    } catch (e) {
      next(e);
    }
  },
  async changePassword(req: Request, res: Response, next: NextFunction) {
    try {
      const r = changePasswordSchema.safeParse(req.body);
      if (!r.success)
        return HttpResponse.badRequest(
          res,
          "Invalid request body",
          zodFieldError(r),
        );
      const d = await authRecoveryService.changePassword(
        req.auth!.userId,
        r.data.currentPassword,
        r.data.newPassword,
      );
      return HttpResponse.success(res, d);
    } catch (e) {
      next(e);
    }
  },

  // ── Email Verification (unchanged) ─────────────────────
  async sendVerification(req: Request, res: Response, next: NextFunction) {
    try {
      const d = await authRecoveryService.sendVerificationEmail(
        req.auth!.userId,
      );
      return HttpResponse.success(res, d);
    } catch (e) {
      next(e);
    }
  },
  async verifyEmail(req: Request, res: Response, next: NextFunction) {
    try {
      const r = verifyEmailSchema.safeParse(req.body);
      if (!r.success)
        return HttpResponse.badRequest(
          res,
          "Invalid request body",
          zodFieldError(r),
        );
      const d = await authRecoveryService.verifyEmail(r.data.token);
      return HttpResponse.success(res, d);
    } catch (e) {
      next(e);
    }
  },

  async sendOtp(req: Request, res: Response, next: NextFunction) {
    try {
      const r = forgotPasswordSchema.safeParse(req.body);
      if (!r.success)
        return HttpResponse.badRequest(
          res,
          "Invalid request body",
          zodFieldError(r),
        );
      const d = await authRecoveryService.sendOtp(r.data.email);
      return HttpResponse.success(res, d);
    } catch (e) {
      next(e);
    }
  },
  async verifyOtp(req: Request, res: Response, next: NextFunction) {
    try {
      const r = otpSchema.safeParse(req.body);
      if (!r.success)
        return HttpResponse.badRequest(
          res,
          "Invalid request body",
          zodFieldError(r),
        );
      const d = await authRecoveryService.verifyOtp(r.data.email, r.data.otp);
      return HttpResponse.success(res, d);
    } catch (e) {
      next(e);
    }
  },

  async updateEmail(req: Request, res: Response, next: NextFunction) {
    try {
      const r = updateEmailSchema.safeParse(req.body);
      if (!r.success)
        return HttpResponse.badRequest(
          res,
          "Invalid request body",
          zodFieldError(r),
        );
      const d = await authRecoveryService.updateEmail(
        req.auth!.userId,
        r.data.email,
        r.data.password,
      );
      return HttpResponse.success(res, d);
    } catch (e) {
      next(e);
    }
  },
  async deactivateAccount(req: Request, res: Response, next: NextFunction) {
    try {
      const r = deactivateAccountSchema.safeParse(req.body);
      if (!r.success)
        return HttpResponse.badRequest(
          res,
          "Invalid request body",
          zodFieldError(r),
        );
      const d = await authRecoveryService.deactivateAccount(
        req.auth!.userId,
        r.data.password,
      );
      return HttpResponse.success(res, d);
    } catch (e) {
      next(e);
    }
  },
};
