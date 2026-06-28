import { Router } from "express";
import { authenticate } from "@shared/middleware/authenticate";
import { loadOrg } from "@shared/middleware/org.middleware";
import { requireFeature } from "@v1/internal/feature-gates/features.middleware";
import { customerController } from "../customer.controller";

const router = Router();

router.use(authenticate);

router.get(
  "/:slug",
  loadOrg,
  requireFeature("customers"),
  customerController.getCustomers,
);
router.get(
  "/:slug/stats",
  loadOrg,
  requireFeature("customers"),
  customerController.getCustomerStats,
);
router.post(
  "/:slug",
  loadOrg,
  requireFeature("customers"),
  customerController.createCustomer,
);
router.patch(
  "/:slug/:customerId",
  loadOrg,
  requireFeature("customers"),
  customerController.updateCustomer,
);
router.delete(
  "/:slug/:customerId",
  loadOrg,
  requireFeature("customers"),
  customerController.deleteCustomer,
);

export default router;
