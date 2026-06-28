import { Router } from "express";
import { authenticate } from "@shared/middleware/authenticate";

import publicRoutes from "./routes/public.invoice.routes";
import internalRoutes from "./routes/internal.invoice.routes";
import systemRoutes from "./routes/system.invoice.routes";

const router = Router();

router.use(authenticate);

router.use("/invoice", publicRoutes);
router.use("/invoice", internalRoutes);
router.use("/invoice/system", systemRoutes);

export default router;