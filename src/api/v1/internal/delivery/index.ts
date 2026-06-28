import { Router } from "express";
import { authenticate } from "@shared/middleware/authenticate";

import publicRoutes from "./routes/public.delivery.routes";
import internalRoutes from "./routes/internal.delivery.routes";
import systemRoutes from "./routes/system.delivery.routes";

const router = Router();

router.use(authenticate);

router.use("/delivery", publicRoutes);
router.use("/delivery", internalRoutes);
router.use("/delivery/system", systemRoutes);

export default router;