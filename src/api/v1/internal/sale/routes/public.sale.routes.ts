import { Router } from "express";
import { authenticate } from "@shared/middleware/authenticate";
import { loadOrg } from "@shared/middleware/org.middleware";
import { resolveApiKey } from "@shared/middleware/apiKey.middleware";
import { saleController } from "../sale.controller";

const router = Router();

// Public checkout — API key auth (for client apps like Archiluxe)
// Mounted at /api/v1/public/sales
router.post("/checkout", resolveApiKey, saleController.createSale);

// Read sale — authenticated (bearer token)
router.get("/:slug/:saleId", authenticate, loadOrg, saleController.getSale);

export default router;
