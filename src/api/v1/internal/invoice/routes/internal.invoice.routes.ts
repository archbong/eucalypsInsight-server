import { Router } from "express";
import { authenticate } from "@shared/middleware/authenticate";
import {
  loadOrg,
  loadOrgWithMembership,
  requireRole,
} from "@shared/middleware/org.middleware";
import { requireFeature } from "@v1/internal/feature-gates/features.middleware";
import { invoiceController } from "../invoice.controller";

const router = Router();

router.use(authenticate);

router.get("/:slug", loadOrg, invoiceController.getInvoices);
router.get("/:slug/stats", loadOrg, invoiceController.getInvoiceStats);
router.get(
  "/:slug/:invoiceId/download",
  loadOrg,
  invoiceController.downloadInvoice,
);
router.get("/:slug/:invoiceId", loadOrg, invoiceController.getInvoice);

router.patch(
  "/:slug/:invoiceId",
  loadOrgWithMembership,
  requireFeature("sales"),
  requireRole("OWNER", "ADMIN"),
  invoiceController.updateInvoice,
);

export default router;
