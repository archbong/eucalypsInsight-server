import { z } from "zod";
import { DeliveryStatus } from "@prisma/client";

export const updateDeliverySchema = z.object({
    status:          z.enum(DeliveryStatus).optional(),
    trackingNumber:  z.string().optional(),
    deliveryAddress: z.string().optional(),
    city:            z.string().optional(),
    state:           z.string().optional(),
    deliveryFee:     z.number().min(0).optional(),
    estimatedAt:     z.coerce.date().optional(),
    dispatchedAt:    z.coerce.date().optional(),
    deliveredAt:     z.coerce.date().optional(),
    notes:           z.string().optional(),
    assignedToId:    z.string().optional(),
});

export const deliveryQuerySchema = z.object({
    status: z.enum(DeliveryStatus).optional(),
    from:   z.coerce.date().optional(),
    to:     z.coerce.date().optional(),
    page:   z.coerce.number().min(1).default(1),
    limit:  z.coerce.number().min(1).max(100).default(20),
});

export type UpdateDeliveryInput = z.infer<typeof updateDeliverySchema>;
export type DeliveryQueryInput  = z.infer<typeof deliveryQuerySchema>;