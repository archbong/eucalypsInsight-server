import { Request, Response, NextFunction } from "express";
import { prisma } from "@lib/prisma";
import { HttpResponse } from "@shared/http/response";
import logger from "@lib/logger";
import { enqueue } from "@lib/queue";

export const complianceController = {
  // Export all user data (GDPR data portability)
  async exportUserData(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.auth!.userId;

      const [user, memberships, sessions, notifications, auditLogs] =
        await Promise.all([
          prisma.user.findUnique({
            where: { id: userId },
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
              avatarUrl: true,
              emailVerified: true,
              createdAt: true,
              updatedAt: true,
            },
          }),
          prisma.organizationMember.findMany({
            where: { userId },
            include: {
              organization: {
                select: { id: true, name: true, slug: true },
              },
            },
          }),
          prisma.session.findMany({
            where: { userId },
            select: {
              id: true,
              ipAddress: true,
              userAgent: true,
              expiresAt: true,
              createdAt: true,
            },
          }),
          prisma.notification.findMany({
            where: { userId },
            select: {
              id: true,
              type: true,
              title: true,
              message: true,
              isRead: true,
              createdAt: true,
            },
          }),
          prisma.auditLog.findMany({
            where: { userId },
            select: {
              id: true,
              action: true,
              entity: true,
              entityId: true,
              createdAt: true,
            },
          }),
        ]);

      logger.info({ type: "data_export", userId }, "User data exported");

      return HttpResponse.success(res, {
        exportedAt: new Date().toISOString(),
        user,
        memberships,
        sessions,
        notifications: notifications.slice(0, 100),
        auditLogs: auditLogs.slice(0, 100),
      });
    } catch (err) {
      next(err);
    }
  },

  // Delete user account (right to be forgotten)
  async deleteAccount(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.auth!.userId;

      // Check if user is the ONLY owner of any organization
      const ownedOrgs = await prisma.organizationMember.findMany({
        where: { userId, role: "OWNER" },
        include: {
          organization: {
            include: {
              members: { where: { role: "OWNER" } },
            },
          },
        },
      });

      const blockingOrgs = ownedOrgs.filter(
        (m) => m.organization.members.length === 1,
      );

      if (blockingOrgs.length > 0) {
        return HttpResponse.conflict(
          res,
          `Cannot delete account: you are the only owner of ${blockingOrgs.length} organization(s). Transfer ownership or delete the organizations first.`,
        );
      }

      // Soft-delete: anonymize user data and revoke all sessions
      await prisma.$transaction([
        prisma.session.deleteMany({ where: { userId } }),
        prisma.organizationMember.deleteMany({ where: { userId } }),
        prisma.user.update({
          where: { id: userId },
          data: {
            email: `deleted-${userId}@anonymous.local`,
            firstName: "Deleted",
            lastName: "User",
            hashedPassword: "",
            emailVerified: false,
            avatarUrl: null,
          },
        }),
      ]);

      logger.info({ type: "account_deleted", userId }, "User account deleted");

      return HttpResponse.success(res, {
        message: "Account deleted successfully",
      });
    } catch (err) {
      next(err);
    }
  },

  // Export audit logs for an organization
  async exportAuditLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const org = req.org!;
      const { from, to } = req.query;

      const where: Record<string, unknown> = { organizationId: org.id };
      if (from || to) {
        const createdAt: Record<string, Date> = {};
        if (from) createdAt.gte = new Date(from as string);
        if (to) createdAt.lte = new Date(to as string);
        where.createdAt = createdAt;
      }

      const logs = await prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: "desc" },
        take: 10000,
        include: {
          user: {
            select: {
              id: true,
              email: true,
              firstName: true,
              lastName: true,
            },
          },
        },
      });

      logger.info(
        { type: "audit_export", organizationId: org.id },
        "Audit logs exported",
      );

      return HttpResponse.success(res, {
        exportedAt: new Date().toISOString(),
        organizationId: org.id,
        organizationName: org.name,
        recordCount: logs.length,
        logs,
      });
    } catch (err) {
      next(err);
    }
  },

  // Export organization data (full org export for tenant)
  async exportOrganizationData(
    req: Request,
    res: Response,
    next: NextFunction,
  ) {
    try {
      const org = req.org!;

      // Enqueue export job (heavy operation)
      const jobId = await enqueue("generate-export", {
        exportJobId: `org-export-${org.id}-${Date.now()}`,
        type: "organization",
        format: "json",
        filters: { organizationId: org.id },
      });

      logger.info(
        {
          type: "org_export_enqueued",
          organizationId: org.id,
          jobId,
        },
        "Organization export enqueued",
      );

      return HttpResponse.success(res, {
        message: "Organization export has been queued",
        jobId,
        estimatedCompletion: "5-10 minutes",
      });
    } catch (err) {
      next(err);
    }
  },

  // Get consent status — persisted to ConsentLog table
  async getConsentStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.auth!.userId;

      let consent = await prisma.consentLog.findUnique({
        where: { userId },
        select: {
          marketing: true,
          analytics: true,
          thirdParty: true,
          updatedAt: true,
          createdAt: true,
        },
      });

      // Lazy-create default consent on first access
      if (!consent) {
        consent = await prisma.consentLog.create({
          data: { userId },
          select: {
            marketing: true,
            analytics: true,
            thirdParty: true,
            updatedAt: true,
            createdAt: true,
          },
        });
      }

      return HttpResponse.success(res, {
        userId,
        consents: {
          marketing: consent.marketing,
          analytics: consent.analytics,
          thirdParty: consent.thirdParty,
        },
        lastUpdated: consent.updatedAt.toISOString(),
      });
    } catch (err) {
      next(err);
    }
  },

  // Update consent preferences — persisted to ConsentLog table
  async updateConsent(req: Request, res: Response, next: NextFunction) {
    try {
      const userId = req.auth!.userId;
      const { consents } = req.body;

      const updated = await prisma.consentLog.upsert({
        where: { userId },
        update: {
          marketing: consents.marketing ?? false,
          analytics: consents.analytics ?? true,
          thirdParty: consents.thirdParty ?? false,
        },
        create: {
          userId,
          marketing: consents.marketing ?? false,
          analytics: consents.analytics ?? true,
          thirdParty: consents.thirdParty ?? false,
        },
      });

      logger.info(
        { type: "consent_updated", userId, consents },
        "Consent preferences updated and persisted",
      );

      return HttpResponse.success(res, {
        message: "Consent preferences updated",
        consents: {
          marketing: updated.marketing,
          analytics: updated.analytics,
          thirdParty: updated.thirdParty,
        },
        lastUpdated: updated.updatedAt.toISOString(),
      });
    } catch (err) {
      next(err);
    }
  },
};
