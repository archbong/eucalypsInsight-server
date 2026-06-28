import { Router } from "express";
import { resolveApiKey } from "@shared/middleware/apiKey.middleware";
import { authenticateCustomer } from "./customer-auth.middleware";
import { customerAuthController } from "./customer-auth.controller";
import { phoneAuthController } from "./phone-auth.controller";

const router = Router();

router.post("/register", resolveApiKey, customerAuthController.register);
router.post("/login", resolveApiKey, customerAuthController.login);

router.post("/phone-otp", resolveApiKey, phoneAuthController.sendOtp);
router.post("/phone-verify", resolveApiKey, phoneAuthController.verifyOtp);

// Authenticated customer routes
router.use("/profile", resolveApiKey, authenticateCustomer);
router.get("/profile", customerAuthController.getProfile);
router.put("/profile", customerAuthController.updateProfile);

export default router;
