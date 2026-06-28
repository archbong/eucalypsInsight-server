import { Router } from "express";
import { authenticate } from "@shared/middleware/authenticate";

import publicRoutes from "./routes/public.inventory.routes";
import internalRoutes from "./routes/internal.inventory.routes";
import systemRoutes from "./routes/system.inventory.routes";

const router = Router();

router.use(authenticate);

router.use("/inventory", publicRoutes);
router.use("/inventory", internalRoutes);
router.use("/inventory/system", systemRoutes);

export default router;