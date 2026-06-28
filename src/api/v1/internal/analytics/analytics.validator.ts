import { z } from "zod";

// Schema for analytics filters
export const analyticsFiltersSchema = z.object({
  dateRange: z
    .object({
      from: z.string().datetime().optional(),
      to: z.string().datetime().optional(),
    })
    .optional(),
  granularity: z.enum(["day", "week", "month", "year"]).optional(),
  categoryId: z.string().optional(),
  productId: z.string().optional(),
  customerId: z.string().optional(),
  warehouseId: z.string().optional(),
  channel: z.string().optional(),
});

export type AnalyticsFilters = z.infer<typeof analyticsFiltersSchema>;

// Schema for export request
export const exportAnalyticsSchema = z.object({
  format: z.enum(["csv", "json", "excel"]).optional().default("csv"),
  filters: analyticsFiltersSchema.optional(),
});

export type ExportAnalyticsInput = z.infer<typeof exportAnalyticsSchema>;

export const analyticsValidator = {
  parseFilters(query: any): AnalyticsFilters {
    const result = analyticsFiltersSchema.safeParse(query);

    if (!result.success) {
      // Return default filters if parsing fails
      return {};
    }

    return result.data;
  },

  parseExportInput(body: any): ExportAnalyticsInput {
    const result = exportAnalyticsSchema.safeParse(body);

    if (!result.success) {
      throw new Error("Invalid export request format");
    }

    return result.data;
  },

  validateFilters(filters: any): AnalyticsFilters {
    return analyticsFiltersSchema.parse(filters);
  },
};
