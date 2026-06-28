import { Router } from "express";
import { authenticate } from "@shared/middleware/authenticate";
import { authController } from "./auth.controller";

const router = Router();

// Public
router.post("/register", authController.register);
router.post("/login", authController.login);
router.post("/refresh", authController.refresh);
router.post("/logout", authController.logout);

// Password recovery (public)
router.post("/forgot-password", authController.forgotPassword);
router.post("/reset-password", authController.resetPassword);

// Email verification + OTP
router.post("/verify-email", authController.verifyEmail);
router.post("/send-otp", authController.sendOtp);
router.post("/verify-otp", authController.verifyOtp);

// Authenticated routes
router.post("/change-password", authenticate, authController.changePassword);
router.post(
  "/send-verification",
  authenticate,
  authController.sendVerification,
);
router.patch("/email", authenticate, authController.updateEmail);
router.post("/deactivate", authenticate, authController.deactivateAccount);

export default router;
