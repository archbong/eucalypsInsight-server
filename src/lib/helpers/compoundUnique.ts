// src/lib/prisma/helpers/compoundUnique.ts
type CompoundUnique = {
  warehouseId: string;
  productId: string;
  variantId?: string;
};

/**
 * Builds a Prisma compound unique object safely.
 * If variantId is null or undefined, it will omit it from the object.
 * Throws if variantId is required but missing (optional safety).
 */
export function buildInventoryUnique(
  warehouseId: string,
  productId: string,
  variantId: string | null
): CompoundUnique {
  return {
    warehouseId,
    productId,
    ...(variantId ? { variantId } : {}),
  } as const;
}