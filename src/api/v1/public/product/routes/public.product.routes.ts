import { Router } from "express";
import { resolveApiKey } from "@shared/middleware/apiKey.middleware";
import { productController } from "../product.controller";

const router = Router();

router.get("/categories", resolveApiKey, productController.getCategories);
router.get("/", resolveApiKey, productController.getProducts);

router.get("/:productId", resolveApiKey, productController.getProduct);

export default router;
