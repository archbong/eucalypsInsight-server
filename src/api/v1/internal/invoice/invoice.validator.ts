import { z } from "zod";
import { InvoiceStatus } from "@prisma/client";

export const updateInvoiceSchema = z.object({
    status:            z.enum(InvoiceStatus).optional(),
    dueDate:           z.coerce.date().optional(),
    notes:             z.string().optional(),
    termsAndConditions: z.string().optional(),
});

export const invoiceQuerySchema = z.object({
    status: z.enum(InvoiceStatus).optional(),
    from:   z.coerce.date().optional(),
    to:     z.coerce.date().optional(),
    page:   z.coerce.number().min(1).default(1),
    limit:  z.coerce.number().min(1).max(100).default(20),
});

export type UpdateInvoiceInput = z.infer<typeof updateInvoiceSchema>;
export type InvoiceQueryInput  = z.infer<typeof invoiceQuerySchema>;