import { Router } from "express";
import { loadOrg } from "@shared/middleware/org.middleware";
import { invoiceController } from "../invoice.controller";

const router = Router();

router.get("/:slug", loadOrg, invoiceController.getInvoices);
router.get("/:slug/stats", loadOrg, invoiceController.getInvoiceStats);
router.get(
  "/:slug/:invoiceId/download",
  loadOrg,
  invoiceController.downloadInvoice,
);
router.get("/:slug/:invoiceId", loadOrg, invoiceController.getInvoice);

export default router;
