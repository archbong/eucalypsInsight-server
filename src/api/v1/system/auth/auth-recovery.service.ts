import crypto from "crypto";
import bcrypt from "bcryptjs";
import { prisma } from "@lib/prisma";
import { authConfig } from "@shared/config/auth.config";
import { AppError } from "@shared/errors/app.error";
import { emailProvider } from "src/modules/notifications/providers/email.provider";
import logger from "@lib/logger";

const TOKEN_BYTES = 32;
const RESET_EXPIRY_MS = 60 * 60 * 1000;
const VERIFY_EXPIRY_MS = 24 * 60 * 60 * 1000;
const OTP_EXPIRY_MS = 10 * 60 * 1000;

function genToken(): string {
  return crypto.randomBytes(TOKEN_BYTES).toString("hex");
}
function genOtp(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

async function sendEmail(to: string, subject: string, html: string) {
  try {
    await emailProvider.send({ to, subject, html });
    return true;
  } catch (e: any) {
    logger.error({ err: e.message }, "Email send failed");
    return false;
  }
}

export const authRecoveryService = {
  // ── FORGOT PASSWORD ──────────────────────────────────────
  async forgotPassword(email: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user || user.isDeactivated) {
      return {
        message:
          "If an account with that email exists, a reset link has been sent.",
      };
    }
    const token = genToken();
    const expires = new Date(Date.now() + RESET_EXPIRY_MS);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordResetToken: token, passwordResetExpires: expires },
    });
    const link = `${process.env.APP_URL || "http://localhost:5173"}/reset-password/${token}`;
    await sendEmail(
      email,
      "Reset your password",
      `<p>Click <a href="${link}">here</a> to reset your password. Expires in 1 hour.</p>`,
    );
    return {
      message: "Password reset link sent to your email.",
      ...(process.env.NODE_ENV === "development" && { devToken: token }),
    };
  },

  // ── RESET PASSWORD ───────────────────────────────────────
  async resetPassword(token: string, newPassword: string) {
    const user = await prisma.user.findFirst({
      where: { passwordResetToken: token },
    });
    if (
      !user ||
      !user.passwordResetExpires ||
      user.passwordResetExpires < new Date()
    ) {
      if (user)
        await prisma.user.update({
          where: { id: user.id },
          data: { passwordResetToken: null, passwordResetExpires: null },
        });
      throw new AppError("Invalid or expired reset token", 400);
    }
    const hash = await bcrypt.hash(newPassword, authConfig.bcryptRounds);
    await prisma.user.update({
      where: { id: user.id },
      data: {
        hashedPassword: hash,
        passwordResetToken: null,
        passwordResetExpires: null,
      },
    });
    await prisma.session.deleteMany({ where: { userId: user.id } });
    logger.info(
      { type: "password_reset_complete", userId: user.id },
      "Password reset complete",
    );
    return { message: "Password reset successfully. Please login." };
  },

  // ── CHANGE PASSWORD ──────────────────────────────────────
  async changePassword(userId: string, currentPw: string, newPw: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError("User not found", 404);
    if (!(await bcrypt.compare(currentPw, user.hashedPassword)))
      throw new AppError("Current password is incorrect", 401);
    const hash = await bcrypt.hash(newPw, authConfig.bcryptRounds);
    await prisma.user.update({
      where: { id: userId },
      data: { hashedPassword: hash },
    });
    await prisma.session.deleteMany({ where: { userId } });
    return { message: "Password changed. Please login again." };
  },

  // ── EMAIL VERIFICATION ───────────────────────────────────
  async sendVerificationEmail(userId: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError("User not found", 404);
    if (user.emailVerified) return { message: "Email already verified." };
    const token = genToken();
    await prisma.user.update({
      where: { id: userId },
      data: {
        verifyEmailToken: token,
        verifyEmailExpires: new Date(Date.now() + VERIFY_EXPIRY_MS),
      },
    });
    const link = `${process.env.APP_URL || "http://localhost:5173"}/verify-email?token=${token}`;
    await sendEmail(
      user.email,
      "Verify your email",
      `<p>Click <a href="${link}">here</a> to verify your email.</p>`,
    );
    return {
      message: "Verification email sent.",
      ...(process.env.NODE_ENV === "development" && { devToken: token }),
    };
  },

  async verifyEmail(token: string) {
    const user = await prisma.user.findFirst({
      where: { verifyEmailToken: token },
    });
    if (
      !user ||
      !user.verifyEmailExpires ||
      user.verifyEmailExpires < new Date()
    )
      throw new AppError("Invalid or expired verification token", 400);
    await prisma.user.update({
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
  async sendOtp(email: string) {
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user)
      return { message: "If an account exists, an OTP has been sent." };
    const otp = genOtp();
    await prisma.user.update({
      where: { id: user.id },
      data: {
        verifyEmailToken: otp,
        verifyEmailExpires: new Date(Date.now() + OTP_EXPIRY_MS),
      },
    });
    await sendEmail(
      email,
      "Your verification code",
      `<p>Your OTP is: <strong>${otp}</strong>. Expires in 10 minutes.</p>`,
    );
    return {
      message: "OTP sent to your email.",
      ...(process.env.NODE_ENV === "development" && { devOtp: otp }),
    };
  },

  async verifyOtp(email: string, otp: string) {
    const user = await prisma.user.findFirst({
      where: { email, verifyEmailToken: otp },
    });
    if (
      !user ||
      !user.verifyEmailExpires ||
      user.verifyEmailExpires < new Date()
    )
      throw new AppError("Invalid or expired OTP", 400);
    await prisma.user.update({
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
  async updateEmail(userId: string, newEmail: string, password: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError("User not found", 404);
    if (!(await bcrypt.compare(password, user.hashedPassword)))
      throw new AppError("Password incorrect", 401);
    if (await prisma.user.findUnique({ where: { email: newEmail } }))
      throw new AppError("Email already in use", 409);
    await prisma.user.update({
      where: { id: userId },
      data: { email: newEmail, emailVerified: false },
    });
    return { message: "Email updated. Please verify your new email." };
  },

  // ── DEACTIVATE / REACTIVATE ─────────────────────────────
  async deactivateAccount(userId: string, password: string) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new AppError("User not found", 404);
    if (!(await bcrypt.compare(password, user.hashedPassword)))
      throw new AppError("Password incorrect", 401);
    await prisma.user.update({
      where: { id: userId },
      data: { isDeactivated: true },
    });
    await prisma.session.deleteMany({ where: { userId } });
    return { message: "Account deactivated." };
  },

  async reactivateAccount(userId: string) {
    await prisma.user.update({
      where: { id: userId },
      data: { isDeactivated: false },
    });
    return { message: "Account reactivated." };
  },
};
