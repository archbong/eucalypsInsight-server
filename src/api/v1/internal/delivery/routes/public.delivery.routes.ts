import { Router } from "express";
import { loadOrg } from "@shared/middleware/org.middleware";
import { deliveryController } from "../delivery.controller";

const router = Router();

router.get("/:slug", loadOrg, deliveryController.getDeliveries);
router.get("/:slug/:deliveryId", loadOrg, deliveryController.getDelivery);
router.get("/:slug/stats", loadOrg, deliveryController.getDeliveryStats);

export default router;