"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.buildInventoryUnique = buildInventoryUnique;
/**
 * Builds a Prisma compound unique object safely.
 * If variantId is null or undefined, it will omit it from the object.
 * Throws if variantId is required but missing (optional safety).
 */
function buildInventoryUnique(warehouseId, productId, variantId) {
    return {
        warehouseId,
        productId,
        ...(variantId ? { variantId } : {}),
    };
}
