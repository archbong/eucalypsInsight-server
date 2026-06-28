import { Router } from "express";
import internalSaleRoutes from "./routes/internal.sale.routes";
import publicSaleRoutes from "./routes/public.sale.routes";
import systemSaleRoutes from "./routes/system.sale.routes";

const router = Router();

router.use("/internal", internalSaleRoutes);
router.use("/public", publicSaleRoutes);
router.use("/system", systemSaleRoutes);

export default router;
