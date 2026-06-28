import { Router } from "express";
import { authenticate } from "@shared/middleware/authenticate";
import {
  loadOrg,
  loadOrgWithMembership,
  requireRole,
} from "@shared/middleware/org.middleware";
import { productController } from "../product.controller";

const router = Router();

router.use(authenticate);

// Static-segment routes MUST come before wildcard /:productId routes
router.get("/:slug", loadOrg, productController.getProducts);
router.get("/:slug/categories", loadOrg, productController.getCategories);
router.post(
  "/:slug/categories",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  productController.createCategory,
);
router.patch(
  "/:slug/categories/:categoryId",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  productController.updateCategory,
);
router.delete(
  "/:slug/categories/:categoryId",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  productController.deleteCategory,
);
router.get("/:slug/suppliers", loadOrg, productController.getSuppliers);
router.post(
  "/:slug/suppliers",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  productController.createSupplier,
);
router.patch(
  "/:slug/suppliers/:supplierId",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  productController.updateSupplier,
);
router.delete(
  "/:slug/suppliers/:supplierId",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  productController.deleteSupplier,
);

// Bulk operations — MUST come before wildcard /:productId routes
router.patch(
  "/:slug/bulk-status",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  productController.bulkUpdateStatus,
);
router.post(
  "/:slug/bulk-delete",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  productController.bulkDelete,
);
router.post(
  "/:slug/import",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  productController.bulkCreate,
);

// Wildcard /:productId routes come AFTER static segments
router.get("/:slug/:productId", loadOrg, productController.getProduct);
router.get(
  "/:slug/:productId/inventory",
  loadOrg,
  productController.getProductStats,
);
router.patch(
  "/:slug/:productId",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  productController.updateProduct,
);
router.delete(
  "/:slug/:productId",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  productController.deleteProduct,
);
router.post(
  "/:slug",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  productController.createProduct,
);

// Media upload
router.post(
  "/:slug/:productId/media",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  productController.addMedia,
);
router.delete(
  "/:slug/:productId/media/:mediaId",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  productController.deleteMedia,
);
router.patch(
  "/:slug/:productId/media/:mediaId/primary",
  loadOrgWithMembership,
  requireRole("OWNER", "ADMIN"),
  productController.setPrimaryMedia,
);

export default router;
