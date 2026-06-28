import { NextFunction, Request, Response } from "express";
import { analyticsService } from "./analytics.service";
import { analyticsValidator } from "./analytics.validator";
import { HttpResponse } from "@shared/http/response";
import { prisma } from "@lib/prisma";
import { analyticsExportQueue } from "src/modules/analytics/queue/analytics.queue";

export const analyticsController = {
  async getDashboardMetrics(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const organizationId = req.org?.id;
      if (!organizationId) {
        HttpResponse.badRequest(res, "Organization context required");
        return;
      }

      const filters = analyticsValidator.parseFilters(req.query);
      const metrics = await analyticsService.getDashboardMetrics(
        organizationId,
        filters,
      );
      HttpResponse.success(res, metrics);
    } catch (err) {
      next(err);
    }
  },

  async getRevenueData(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const organizationId = req.org?.id;
      if (!organizationId) {
        HttpResponse.badRequest(res, "Organization context required");
        return;
      }

      const filters = analyticsValidator.parseFilters(req.query);
      const revenueData = await analyticsService.getRevenueData(
        organizationId,
        filters,
      );
      HttpResponse.success(res, revenueData);
    } catch (err) {
      next(err);
    }
  },

  async getCustomerAcquisition(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const organizationId = req.org?.id;
      if (!organizationId) {
        HttpResponse.badRequest(res, "Organization context required");
        return;
      }

      const filters = analyticsValidator.parseFilters(req.query);
      const customerData = await analyticsService.getCustomerAcquisition(
        organizationId,
        filters,
      );
      HttpResponse.success(res, customerData);
    } catch (err) {
      next(err);
    }
  },

  async getTopCustomers(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const organizationId = req.org?.id;
      if (!organizationId) {
        HttpResponse.badRequest(res, "Organization context required");
        return;
      }

      const filters = analyticsValidator.parseFilters(req.query);
      const topCustomers = await analyticsService.getTopCustomers(
        organizationId,
        filters,
      );
      HttpResponse.success(res, topCustomers);
    } catch (err) {
      next(err);
    }
  },

  async getInventoryAnalytics(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const organizationId = req.org?.id;
      if (!organizationId) {
        HttpResponse.badRequest(res, "Organization context required");
        return;
      }

      const inventoryAnalytics =
        await analyticsService.getInventoryAnalytics(organizationId);
      HttpResponse.success(res, inventoryAnalytics);
    } catch (err) {
      next(err);
    }
  },

  async getSalesChannelAnalytics(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const organizationId = req.org?.id;
      if (!organizationId) {
        HttpResponse.badRequest(res, "Organization context required");
        return;
      }

      const filters = analyticsValidator.parseFilters(req.query);
      const channelAnalytics = await analyticsService.getSalesChannelAnalytics(
        organizationId,
        filters,
      );
      HttpResponse.success(res, channelAnalytics);
    } catch (err) {
      next(err);
    }
  },

  async getProductAnalytics(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const organizationId = req.org?.id;
      if (!organizationId) {
        HttpResponse.badRequest(res, "Organization context required");
        return;
      }

      const filters = analyticsValidator.parseFilters(req.query);
      const productAnalytics = await analyticsService.getProductAnalytics(
        organizationId,
        filters,
      );
      HttpResponse.success(res, productAnalytics);
    } catch (err) {
      next(err);
    }
  },

  async exportAnalytics(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    const resAny = res as any;
    try {
      const organizationId = req.org?.id;
      if (!organizationId) {
        HttpResponse.badRequest(res, "Organization context required");
        return;
      }

      const filters = analyticsValidator.parseFilters(req.query);
      const format = String(req.query.format || "csv");

      const job = await prisma.exportJob.create({
        data: {
          organizationId,
          type: "analytics",
          format,
          filters,
          status: analyticsExportQueue ? "queued" : "pending",
        },
      });

      if (analyticsExportQueue) {
        await analyticsExportQueue.add(
          "export",
          { jobId: job.id },
          {
            attempts: 5,
            backoff: { type: "exponential", delay: 2000 },
          },
        );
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
    } catch (err) {
      next(err);
    }
  },

  async getExportStatus(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    const resAny = res as any;
    const id = req.params.id as string;

    const job = await prisma.exportJob.findUnique({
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

  async downloadExport(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    const resAny = res as any;
    const id = req.params.id as string;

    const job = await prisma.exportJob.findUnique({
      where: { id },
    });

    if (!job || job.status !== "completed" || !job.fileUrl) {
      resAny.status(400).json({ success: false, message: "File not ready" });
      return;
    }

    resAny.redirect(job.fileUrl);
  },
};
