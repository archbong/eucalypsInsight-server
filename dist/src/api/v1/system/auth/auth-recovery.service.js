"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authRecoveryService = void 0;
const crypto_1 = __importDefault(require("crypto"));
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const prisma_1 = require("@lib/prisma");
const auth_config_1 = require("@shared/config/auth.config");
const app_error_1 = require("@shared/errors/app.error");
const email_provider_1 = require("src/modules/notifications/providers/email.provider");
const logger_1 = __importDefault(require("@lib/logger"));
const TOKEN_BYTES = 32;
const RESET_EXPIRY_MS = 60 * 60 * 1000;
const VERIFY_EXPIRY_MS = 24 * 60 * 60 * 1000;
const OTP_EXPIRY_MS = 10 * 60 * 1000;
function genToken() {
    return crypto_1.default.randomBytes(TOKEN_BYTES).toString("hex");
}
function genOtp() {
    return String(Math.floor(100000 + Math.random() * 900000));
}
async function sendEmail(to, subject, html) {
    try {
        await email_provider_1.emailProvider.send({ to, subject, html });
        return true;
    }
    catch (e) {
        logger_1.default.error({ err: e.message }, "Email send failed");
        return false;
    }
}
exports.authRecoveryService = {
    // ── FORGOT PASSWORD ──────────────────────────────────────
    async forgotPassword(email) {
        const user = await prisma_1.prisma.user.findUnique({ where: { email } });
        if (!user || user.isDeactivated) {
            return {
                message: "If an account with that email exists, a reset link has been sent.",
            };
        }
        const token = genToken();
        const expires = new Date(Date.now() + RESET_EXPIRY_MS);
        await prisma_1.prisma.user.update({
            where: { id: user.id },
            data: { passwordResetToken: token, passwordResetExpires: expires },
        });
        const link = `${process.env.APP_URL || "http://localhost:5173"}/reset-password/${token}`;
        await sendEmail(email, "Reset your password", `<p>Click <a href="${link}">here</a> to reset your password. Expires in 1 hour.</p>`);
        return {
            message: "Password reset link sent to your email.",
            ...(process.env.NODE_ENV === "development" && { devToken: token }),
        };
    },
    // ── RESET PASSWORD ───────────────────────────────────────
    async resetPassword(token, newPassword) {
        const user = await prisma_1.prisma.user.findFirst({
            where: { passwordResetToken: token },
        });
        if (!user ||
            !user.passwordResetExpires ||
            user.passwordResetExpires < new Date()) {
            if (user)
                await prisma_1.prisma.user.update({
                    where: { id: user.id },
                    data: { passwordResetToken: null, passwordResetExpires: null },
                });
            throw new app_error_1.AppError("Invalid or expired reset token", 400);
        }
        const hash = await bcryptjs_1.default.hash(newPassword, auth_config_1.authConfig.bcryptRounds);
        await prisma_1.prisma.user.update({
            where: { id: user.id },
            data: {
                hashedPassword: hash,
                passwordResetToken: null,
                passwordResetExpires: null,
            },
        });
        await prisma_1.prisma.session.deleteMany({ where: { userId: user.id } });
        logger_1.default.info({ type: "password_reset_complete", userId: user.id }, "Password reset complete");
        return { message: "Password reset successfully. Please login." };
    },
    // ── CHANGE PASSWORD ──────────────────────────────────────
    async changePassword(userId, currentPw, newPw) {
        const user = await prisma_1.prisma.user.findUnique({ where: { id: userId } });
        if (!user)
            throw new app_error_1.AppError("User not found", 404);
        if (!(await bcryptjs_1.default.compare(currentPw, user.hashedPassword)))
            throw new app_error_1.AppError("Current password is incorrect", 401);
        const hash = await bcryptjs_1.default.hash(newPw, auth_config_1.authConfig.bcryptRounds);
        await prisma_1.prisma.user.update({
            where: { id: userId },
            data: { hashedPassword: hash },
        });
        await prisma_1.prisma.session.deleteMany({ where: { userId } });
        return { message: "Password changed. Please login again." };
    },
    // ── EMAIL VERIFICATION ───────────────────────────────────
    async sendVerificationEmail(userId) {
        const user = await prisma_1.prisma.user.findUnique({ where: { id: userId } });
        if (!user)
            throw new app_error_1.AppError("User not found", 404);
        if (user.emailVerified)
            return { message: "Email already verified." };
        const token = genToken();
        await prisma_1.prisma.user.update({
            where: { id: userId },
            data: {
                verifyEmailToken: token,
                verifyEmailExpires: new Date(Date.now() + VERIFY_EXPIRY_MS),
            },
        });
        const link = `${process.env.APP_URL || "http://localhost:5173"}/verify-email?token=${token}`;
        await sendEmail(user.email, "Verify your email", `<p>Click <a href="${link}">here</a> to verify your email.</p>`);
        return {
            message: "Verification email sent.",
            ...(process.env.NODE_ENV === "development" && { devToken: token }),
        };
    },
    async verifyEmail(token) {
        const user = await prisma_1.prisma.user.findFirst({
            where: { verifyEmailToken: token },
        });
        if (!user ||
            !user.verifyEmailExpires ||
            user.verifyEmailExpires < new Date())
            throw new app_error_1.AppError("Invalid or expired verification token", 400);
        await prisma_1.prisma.user.update({
            where: { id: user.id },
            data: {
                emailVerified: true,
                verifyEmailToken: null,
                verifyEmailExpires: null,
            },
        });
        return { message: "Email verified." };
    },
    // ── OTP VERIFICATION ─────────────────────────────────────
    async sendOtp(email) {
        const user = await prisma_1.prisma.user.findUnique({ where: { email } });
        if (!user)
            return { message: "If an account exists, an OTP has been sent." };
        const otp = genOtp();
        await prisma_1.prisma.user.update({
            where: { id: user.id },
            data: {
                verifyEmailToken: otp,
                verifyEmailExpires: new Date(Date.now() + OTP_EXPIRY_MS),
            },
        });
        await sendEmail(email, "Your verification code", `<p>Your OTP is: <strong>${otp}</strong>. Expires in 10 minutes.</p>`);
        return {
            message: "OTP sent to your email.",
            ...(process.env.NODE_ENV === "development" && { devOtp: otp }),
        };
    },
    async verifyOtp(email, otp) {
        const user = await prisma_1.prisma.user.findFirst({
            where: { email, verifyEmailToken: otp },
        });
        if (!user ||
            !user.verifyEmailExpires ||
            user.verifyEmailExpires < new Date())
            throw new app_error_1.AppError("Invalid or expired OTP", 400);
        await prisma_1.prisma.user.update({
            where: { id: user.id },
            data: {
                emailVerified: true,
                verifyEmailToken: null,
                verifyEmailExpires: null,
            },
        });
        return { message: "OTP verified." };
    },
    // ── UPDATE EMAIL ─────────────────────────────────────────
    async updateEmail(userId, newEmail, password) {
        const user = await prisma_1.prisma.user.findUnique({ where: { id: userId } });
        if (!user)
            throw new app_error_1.AppError("User not found", 404);
        if (!(await bcryptjs_1.default.compare(password, user.hashedPassword)))
            throw new app_error_1.AppError("Password incorrect", 401);
        if (await prisma_1.prisma.user.findUnique({ where: { email: newEmail } }))
            throw new app_error_1.AppError("Email already in use", 409);
        await prisma_1.prisma.user.update({
            where: { id: userId },
            data: { email: newEmail, emailVerified: false },
        });
        return { message: "Email updated. Please verify your new email." };
    },
    // ── DEACTIVATE / REACTIVATE ─────────────────────────────
    async deactivateAccount(userId, password) {
        const user = await prisma_1.prisma.user.findUnique({ where: { id: userId } });
        if (!user)
            throw new app_error_1.AppError("User not found", 404);
        if (!(await bcryptjs_1.default.compare(password, user.hashedPassword)))
            throw new app_error_1.AppError("Password incorrect", 401);
        await prisma_1.prisma.user.update({
            where: { id: userId },
            data: { isDeactivated: true },
        });
        await prisma_1.prisma.session.deleteMany({ where: { userId } });
        return { message: "Account deactivated." };
    },
    async reactivateAccount(userId) {
        await prisma_1.prisma.user.update({
            where: { id: userId },
            data: { isDeactivated: false },
        });
        return { message: "Account reactivated." };
    },
};
