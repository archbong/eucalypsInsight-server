"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const authenticate_1 = require("@shared/middleware/authenticate");
const auth_controller_1 = require("./auth.controller");
const router = (0, express_1.Router)();
// Public
router.post("/register", auth_controller_1.authController.register);
router.post("/login", auth_controller_1.authController.login);
router.post("/refresh", auth_controller_1.authController.refresh);
router.post("/logout", auth_controller_1.authController.logout);
// Password recovery (public)
router.post("/forgot-password", auth_controller_1.authController.forgotPassword);
router.post("/reset-password", auth_controller_1.authController.resetPassword);
// Email verification + OTP
router.post("/verify-email", auth_controller_1.authController.verifyEmail);
router.post("/send-otp", auth_controller_1.authController.sendOtp);
router.post("/verify-otp", auth_controller_1.authController.verifyOtp);
// Authenticated routes
router.post("/change-password", authenticate_1.authenticate, auth_controller_1.authController.changePassword);
router.post("/send-verification", authenticate_1.authenticate, auth_controller_1.authController.sendVerification);
router.patch("/email", authenticate_1.authenticate, auth_controller_1.authController.updateEmail);
router.post("/deactivate", authenticate_1.authenticate, auth_controller_1.authController.deactivateAccount);
exports.default = router;
