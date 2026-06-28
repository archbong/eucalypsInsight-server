"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deactivateAccountSchema = exports.updateEmailSchema = exports.sendVerificationSchema = exports.verifyEmailSchema = exports.changePasswordSchema = exports.resetPasswordSchema = exports.forgotPasswordSchema = exports.refreshTokenSchema = exports.loginSchema = exports.registerSchema = void 0;
const zod_to_openapi_1 = require("@asteasolutions/zod-to-openapi");
const zod_1 = require("zod");
(0, zod_to_openapi_1.extendZodWithOpenApi)(zod_1.z);
exports.registerSchema = zod_1.z
    .object({
    firstName: zod_1.z
        .string()
        .min(1, "First name is required")
        .openapi({ example: "Samuel" }),
    lastName: zod_1.z
        .string()
        .min(1, "Last name is required")
        .openapi({ example: "Archibong" }),
    email: zod_1.z
        .email("Invalid email address")
        .openapi({ example: "samuel.archibong@example.com" }),
    password: zod_1.z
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
exports.loginSchema = zod_1.z
    .object({
    email: zod_1.z
        .email("Invalid email address")
        .openapi({ example: "samuel.archibong@example.com" }),
    password: zod_1.z
        .string()
        .min(1, "Password is required")
        .openapi({ example: "P@ssword123" }),
})
    .openapi("LoginRequest");
exports.refreshTokenSchema = zod_1.z
    .object({
    refreshToken: zod_1.z
        .string()
        .min(1, "Refresh token is required")
        .openapi({
        example: "def5020054760492...",
        description: "The long-lived refresh token provided during login",
    }),
})
    .openapi("RefreshTokenRequest");
// ── Password Recovery ──────────────────────────────────────
exports.forgotPasswordSchema = zod_1.z
    .object({
    email: zod_1.z.email("Invalid email address"),
})
    .openapi("ForgotPasswordRequest");
exports.resetPasswordSchema = zod_1.z
    .object({
    token: zod_1.z.string().min(1, "Reset token is required"),
    password: zod_1.z.string().min(8).regex(/[A-Z]/).regex(/[0-9]/),
})
    .openapi("ResetPasswordRequest");
exports.changePasswordSchema = zod_1.z
    .object({
    currentPassword: zod_1.z.string().min(1),
    newPassword: zod_1.z.string().min(8).regex(/[A-Z]/).regex(/[0-9]/),
})
    .openapi("ChangePasswordRequest");
// ── Email Verification ─────────────────────────────────────
exports.verifyEmailSchema = zod_1.z
    .object({
    token: zod_1.z.string().min(1, "Verification token is required"),
})
    .openapi("VerifyEmailRequest");
exports.sendVerificationSchema = zod_1.z.object({}).optional();
// ── Account Management ─────────────────────────────────────
exports.updateEmailSchema = zod_1.z
    .object({
    email: zod_1.z.email("Invalid email address"),
    password: zod_1.z.string().min(1, "Password is required for email change"),
})
    .openapi("UpdateEmailRequest");
exports.deactivateAccountSchema = zod_1.z
    .object({
    password: zod_1.z.string().min(1, "Password is required to deactivate"),
})
    .openapi("DeactivateAccountRequest");
