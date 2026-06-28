import { Router } from "express";
import { authenticate } from "@shared/middleware/authenticate";
import { requireSystemAdmin } from "@shared/middleware/org.middleware";
import { productController } from "../product.controller";

const router = Router();

router.use(authenticate);
router.use(requireSystemAdmin);

router.get("/stats", productController.getProductStats);

export default router;
