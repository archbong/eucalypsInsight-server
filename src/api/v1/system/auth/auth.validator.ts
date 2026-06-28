import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import { z } from "zod";

extendZodWithOpenApi(z);

export const registerSchema = z
  .object({
    firstName: z
      .string()
      .min(1, "First name is required")
      .openapi({ example: "Samuel" }),
    lastName: z
      .string()
      .min(1, "Last name is required")
      .openapi({ example: "Archibong" }),
    email: z
      .email("Invalid email address")
      .openapi({ example: "samuel.archibong@example.com" }),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Must contain at least one uppercase letter")
      .regex(/[0-9]/, "Must contain at least one number")
      .openapi({
        example: "P@ssword123",
        description: "Must include 1 uppercase and 1 number",
      }),
  })
  .openapi("RegisterRequest");

export const loginSchema = z
  .object({
    email: z
      .email("Invalid email address")
      .openapi({ example: "samuel.archibong@example.com" }),
    password: z
      .string()
      .min(1, "Password is required")
      .openapi({ example: "P@ssword123" }),
  })
  .openapi("LoginRequest");

export const refreshTokenSchema = z
  .object({
    refreshToken: z
      .string()
      .min(1, "Refresh token is required")
      .openapi({
        example: "def5020054760492...",
        description: "The long-lived refresh token provided during login",
      }),
  })
  .openapi("RefreshTokenRequest");

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshToken = z.infer<typeof refreshTokenSchema>;

// ── Password Recovery ──────────────────────────────────────
export const forgotPasswordSchema = z
  .object({
    email: z.email("Invalid email address"),
  })
  .openapi("ForgotPasswordRequest");

export const resetPasswordSchema = z
  .object({
    token: z.string().min(1, "Reset token is required"),
    password: z.string().min(8).regex(/[A-Z]/).regex(/[0-9]/),
  })
  .openapi("ResetPasswordRequest");

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8).regex(/[A-Z]/).regex(/[0-9]/),
  })
  .openapi("ChangePasswordRequest");

// ── Email Verification ─────────────────────────────────────
export const verifyEmailSchema = z
  .object({
    token: z.string().min(1, "Verification token is required"),
  })
  .openapi("VerifyEmailRequest");

export const sendVerificationSchema = z.object({}).optional();

// ── Account Management ─────────────────────────────────────
export const updateEmailSchema = z
  .object({
    email: z.email("Invalid email address"),
    password: z.string().min(1, "Password is required for email change"),
  })
  .openapi("UpdateEmailRequest");

export const deactivateAccountSchema = z
  .object({
    password: z.string().min(1, "Password is required to deactivate"),
  })
  .openapi("DeactivateAccountRequest");
