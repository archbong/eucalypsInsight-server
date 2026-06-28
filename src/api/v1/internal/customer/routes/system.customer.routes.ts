import { Router } from "express";
import { authenticate } from "@shared/middleware/authenticate";

const router = Router();

router.use(authenticate);

// reserved for platform-level customer intelligence later
// (cross-org analytics, fraud detection, etc.)

export default router;