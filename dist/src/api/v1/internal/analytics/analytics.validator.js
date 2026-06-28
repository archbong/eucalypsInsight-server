"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.analyticsValidator = exports.exportAnalyticsSchema = exports.analyticsFiltersSchema = void 0;
const zod_1 = require("zod");
// Schema for analytics filters
exports.analyticsFiltersSchema = zod_1.z.object({
    dateRange: zod_1.z
        .object({
        from: zod_1.z.string().datetime().optional(),
        to: zod_1.z.string().datetime().optional(),
    })
        .optional(),
    granularity: zod_1.z.enum(["day", "week", "month", "year"]).optional(),
    categoryId: zod_1.z.string().optional(),
    productId: zod_1.z.string().optional(),
    customerId: zod_1.z.string().optional(),
    warehouseId: zod_1.z.string().optional(),
    channel: zod_1.z.string().optional(),
});
// Schema for export request
exports.exportAnalyticsSchema = zod_1.z.object({
    format: zod_1.z.enum(["csv", "json", "excel"]).optional().default("csv"),
    filters: exports.analyticsFiltersSchema.optional(),
});
exports.analyticsValidator = {
    parseFilters(query) {
        const result = exports.analyticsFiltersSchema.safeParse(query);
        if (!result.success) {
            // Return default filters if parsing fails
            return {};
        }
        return result.data;
    },
    parseExportInput(body) {
        const result = exports.exportAnalyticsSchema.safeParse(body);
        if (!result.success) {
            throw new Error("Invalid export request format");
        }
        return result.data;
    },
    validateFilters(filters) {
        return exports.analyticsFiltersSchema.parse(filters);
    },
};
