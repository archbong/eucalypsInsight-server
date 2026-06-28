import { Router } from "express";
import { loadOrg } from "@shared/middleware/org.middleware";
import { inventoryController } from "../inventory.controller";

const router = Router();

router.get("/:slug", loadOrg, inventoryController.getInventory);
router.get("/:slug/purchase-orders", loadOrg, inventoryController.getPurchaseOrders);
router.get("/:slug/valuation", loadOrg, inventoryController.getInventoryValuation);

export default router;