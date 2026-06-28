import { Router } from "express";
import { authenticate } from "@shared/middleware/authenticate";

const router = Router();

router.use(authenticate);

// future:
// - cross-org sales intelligence
// - fraud detection
// - platform metrics

export default router;