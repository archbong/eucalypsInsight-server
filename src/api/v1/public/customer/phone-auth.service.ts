// Phone OTP Login Service
import { prisma } from "@lib/prisma";
import jwt from "jsonwebtoken";

var JWT_SECRET = process.env.JWT_ACCESS_SECRET || "dev-secret";

// In-memory OTP store (use Redis in production)
var otpStore: Record<string, { otp: string; expiresAt: number }> = {};

export var phoneAuthService = {
  sendOtp: async function (phone: string, organizationId: string) {
    var customer = await prisma.customer.findFirst({
      where: { organizationId: organizationId, phone: phone },
    });

    if (!customer) {
      throw new Error("No account found with this phone number");
    }

    // Generate 6-digit OTP
    var otp = String(Math.floor(100000 + Math.random() * 900000));
    var key = organizationId + ":" + phone;
    otpStore[key] = { otp: otp, expiresAt: Date.now() + 10 * 60 * 1000 };

    // Try sending via Resend if configured, otherwise OTP is in-memory only
    try {
      var { Resend } = await import("resend");
      var resend = new Resend(process.env.RESEND_API_KEY || "");
      if (customer.email && process.env.RESEND_API_KEY) {
        await resend.emails.send({
          from: "Gokana Wine <noreply@gokanawine.com>",
          to: customer.email,
          subject: "Your login code: " + otp,
          text:
            "Use this code to sign in: " +
            otp +
            "\n\nThis code expires in 10 minutes.",
        });
      }
    } catch (e) {
      // Resend not configured — OTP still works in-memory for dev
      console.log("Phone OTP (dev mode):", phone, "->", otp);
    }

    return { message: "Verification code sent", phone: phone };
  },

  verifyOtp: async function (
    phone: string,
    code: string,
    organizationId: string,
  ) {
    var key = organizationId + ":" + phone;
    var entry = otpStore[key];

    if (!entry) {
      throw new Error("No verification code requested. Please try again.");
    }

    if (Date.now() > entry.expiresAt) {
      delete otpStore[key];
      throw new Error(
        "Verification code has expired. Please request a new one.",
      );
    }

    if (entry.otp !== code) {
      throw new Error("Invalid verification code.");
    }

    delete otpStore[key];

    var customer = await prisma.customer.findFirst({
      where: { organizationId: organizationId, phone: phone },
    });

    if (!customer) {
      throw new Error("Account not found.");
    }

    var token = jwt.sign(
      {
        customerId: customer.id,
        email: customer.email,
        organizationId: organizationId,
      },
      JWT_SECRET,
      { expiresIn: "7d" } as any,
    );

    var safe = {
      id: customer.id,
      type: customer.type,
      firstName: customer.firstName,
      lastName: customer.lastName,
      email: customer.email,
      phone: customer.phone,
      address: customer.address,
      city: customer.city,
      state: customer.state,
      status: customer.status,
      isActive: customer.isActive,
      createdAt: customer.createdAt,
      updatedAt: customer.updatedAt,
    };

    return { customer: safe, token: token };
  },
};
