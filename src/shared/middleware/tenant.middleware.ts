import { Request, Response, NextFunction } from "express";
import { prisma } from "@lib/prisma";
import logger from "@lib/logger";

// Check if tenant is suspended
export const checkTenantActive = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const org = req.org;
  if (!org) return next();

  try {
    // Verify organization still exists and check subscription status
    const orgRecord = await prisma.organization.findUnique({
      where: { id: org.id },
      select: {
        id: true,
        subscription: {
          select: {
            status: true,
            currentPeriodEnd: true,
          },
        },
      },
    });

    if (!orgRecord) {
      logger.warn(
        {
          type: "tenant_not_found",
          organizationId: org.id,
          slug: org.slug,
        },
        "Tenant organization not found during active check",
      );
      res.status(404).json({
        success: false,
        code: "TENANT_NOT_FOUND",
        message: "Organization not found",
      });
      return;
    }

    // Check subscription status
    const subscription = orgRecord.subscription;

    if (subscription) {
      // Check if subscription is in a non-active terminal state
      if (
        subscription.status === "CANCELED" ||
        subscription.status === "UNPAID"
      ) {
        logger.warn(
          {
            type: "tenant_subscription_inactive",
            organizationId: org.id,
            slug: org.slug,
            subscriptionStatus: subscription.status,
          },
          "Tenant subscription is inactive, blocking request",
        );
        res.status(402).json({
          success: false,
          code: "SUBSCRIPTION_INACTIVE",
          message:
            "Your subscription is no longer active. Please renew to continue.",
        });
        return;
      }

      // Check if subscription period has ended (grace period handling)
      if (
        subscription.currentPeriodEnd &&
        new Date(subscription.currentPeriodEnd) < new Date() &&
        subscription.status === "ACTIVE"
      ) {
        logger.warn(
          {
            type: "tenant_subscription_period_ended",
            organizationId: org.id,
            slug: org.slug,
            currentPeriodEnd: subscription.currentPeriodEnd,
          },
          "Tenant subscription period ended, may be in grace period",
        );
        // Allow through (grace period) but log warning
        // Set a header so upstream can handle grace-period behavior
        res.setHeader("X-Subscription-Grace", "true");
      }
    }

    // Check if organization has exceeded usage limits
    // This is a placeholder for real usage limit checking
    // In production, check subscription status and usage limits
    // via a usage tracking service.

    next();
  } catch (err) {
    logger.error(
      {
        type: "tenant_active_check_error",
        err,
        organizationId: org.id,
        slug: org.slug,
      },
      "Error checking tenant active status",
    );
    // Don't block the request on monitoring errors - fail open
    next();
  }
};

// Rate limit per tenant (in addition to global rate limits)
export const tenantRateLimit = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  // This is handled by api-quota.middleware.ts for per-tenant quotas
  // This middleware serves as a marker/placeholder for tenant-aware rate limiting
  next();
};
