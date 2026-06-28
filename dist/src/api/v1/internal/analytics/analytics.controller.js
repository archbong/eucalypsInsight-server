"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.analyticsController = void 0;
const analytics_service_1 = require("./analytics.service");
const analytics_validator_1 = require("./analytics.validator");
const response_1 = require("@shared/http/response");
const prisma_1 = require("@lib/prisma");
const analytics_queue_1 = require("src/modules/analytics/queue/analytics.queue");
exports.analyticsController = {
    async getDashboardMetrics(req, res, next) {
        try {
            const organizationId = req.org?.id;
            if (!organizationId) {
                response_1.HttpResponse.badRequest(res, "Organization context required");
                return;
            }
            const filters = analytics_validator_1.analyticsValidator.parseFilters(req.query);
            const metrics = await analytics_service_1.analyticsService.getDashboardMetrics(organizationId, filters);
            response_1.HttpResponse.success(res, metrics);
        }
        catch (err) {
            next(err);
        }
    },
    async getRevenueData(req, res, next) {
        try {
            const organizationId = req.org?.id;
            if (!organizationId) {
                response_1.HttpResponse.badRequest(res, "Organization context required");
                return;
            }
            const filters = analytics_validator_1.analyticsValidator.parseFilters(req.query);
            const revenueData = await analytics_service_1.analyticsService.getRevenueData(organizationId, filters);
            response_1.HttpResponse.success(res, revenueData);
        }
        catch (err) {
            next(err);
        }
    },
    async getCustomerAcquisition(req, res, next) {
        try {
            const organizationId = req.org?.id;
            if (!organizationId) {
                response_1.HttpResponse.badRequest(res, "Organization context required");
                return;
            }
            const filters = analytics_validator_1.analyticsValidator.parseFilters(req.query);
            const customerData = await analytics_service_1.analyticsService.getCustomerAcquisition(organizationId, filters);
            response_1.HttpResponse.success(res, customerData);
        }
        catch (err) {
            next(err);
        }
    },
    async getTopCustomers(req, res, next) {
        try {
            const organizationId = req.org?.id;
            if (!organizationId) {
                response_1.HttpResponse.badRequest(res, "Organization context required");
                return;
            }
            const filters = analytics_validator_1.analyticsValidator.parseFilters(req.query);
            const topCustomers = await analytics_service_1.analyticsService.getTopCustomers(organizationId, filters);
            response_1.HttpResponse.success(res, topCustomers);
        }
        catch (err) {
            next(err);
        }
    },
    async getInventoryAnalytics(req, res, next) {
        try {
            const organizationId = req.org?.id;
            if (!organizationId) {
                response_1.HttpResponse.badRequest(res, "Organization context required");
                return;
            }
            const inventoryAnalytics = await analytics_service_1.analyticsService.getInventoryAnalytics(organizationId);
            response_1.HttpResponse.success(res, inventoryAnalytics);
        }
        catch (err) {
            next(err);
        }
    },
    async getSalesChannelAnalytics(req, res, next) {
        try {
            const organizationId = req.org?.id;
            if (!organizationId) {
                response_1.HttpResponse.badRequest(res, "Organization context required");
                return;
            }
            const filters = analytics_validator_1.analyticsValidator.parseFilters(req.query);
            const channelAnalytics = await analytics_service_1.analyticsService.getSalesChannelAnalytics(organizationId, filters);
            response_1.HttpResponse.success(res, channelAnalytics);
        }
        catch (err) {
            next(err);
        }
    },
    async getProductAnalytics(req, res, next) {
        try {
            const organizationId = req.org?.id;
            if (!organizationId) {
                response_1.HttpResponse.badRequest(res, "Organization context required");
                return;
            }
            const filters = analytics_validator_1.analyticsValidator.parseFilters(req.query);
            const productAnalytics = await analytics_service_1.analyticsService.getProductAnalytics(organizationId, filters);
            response_1.HttpResponse.success(res, productAnalytics);
        }
        catch (err) {
            next(err);
        }
    },
    async exportAnalytics(req, res, next) {
        const resAny = res;
        try {
            const organizationId = req.org?.id;
            if (!organizationId) {
                response_1.HttpResponse.badRequest(res, "Organization context required");
                return;
            }
            const filters = analytics_validator_1.analyticsValidator.parseFilters(req.query);
            const format = String(req.query.format || "csv");
            const job = await prisma_1.prisma.exportJob.create({
                data: {
                    organizationId,
                    type: "analytics",
                    format,
                    filters,
                    status: analytics_queue_1.analyticsExportQueue ? "queued" : "pending",
                },
            });
            if (analytics_queue_1.analyticsExportQueue) {
                await analytics_queue_1.analyticsExportQueue.add("export", { jobId: job.id }, {
                    attempts: 5,
                    backoff: { type: "exponential", delay: 2000 },
                });
            }
            resAny.status(200).json({
                success: true,
                message: "Export job created successfully",
                data: {
                    jobId: job.id,
                    status: job.status,
                    statusUrl: `/api/v1/modules/analytics/exports/${job.id}/status`,
                    downloadUrl: null,
                },
            });
        }
        catch (err) {
            next(err);
        }
    },
    async getExportStatus(req, res, next) {
        const resAny = res;
        const id = req.params.id;
        const job = await prisma_1.prisma.exportJob.findUnique({
            where: { id },
        });
        if (!job) {
            resAny
                .status(404)
                .json({ success: false, message: "Export job not found" });
            return;
        }
        resAny.status(200).json({
            success: true,
            message: "Success",
            data: {
                jobId: job.id,
                status: job.status,
                downloadUrl: job.fileUrl,
                error: job.error,
            },
        });
    },
    async downloadExport(req, res, next) {
        const resAny = res;
        const id = req.params.id;
        const job = await prisma_1.prisma.exportJob.findUnique({
            where: { id },
        });
        if (!job || job.status !== "completed" || !job.fileUrl) {
            resAny.status(400).json({ success: false, message: "File not ready" });
            return;
        }
        resAny.redirect(job.fileUrl);
    },
};
