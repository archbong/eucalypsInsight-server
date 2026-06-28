import { Request, Response, NextFunction } from "express";
import { prisma } from "@lib/prisma";
import { AppError } from "@shared/errors/app.error";

const resolveOrganization = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const slug = req.params.slug as string;

  if (!slug) {
    res.status(400).json({
      success: false,
      message: "Organization slug missing in url",
    });
    return;
  }

  const org = await prisma.organization.findUnique({
    where: { slug },
  });

  if (!org) {
    return next(new AppError("Organization not found", 404, true));
  }

  req.org = org;
  next();
};

export const attachMembership = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const org = req.org!;

  const member = await prisma.organizationMember.findUnique({
    where: {
      organizationId_userId: {
        organizationId: org.id,
        userId: req.auth!.userId,
      },
    },
  });

  if (!member) {
    res.status(403).json({
      success: false,
      message: "Access denied",
    });
    return;
  }

  req.member = member;
  next();
};

export const requireRole = (...roles: string[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.member || !roles.includes(req.member.role)) {
      console.log(`Member role: ${req.member?.role}`)
      res.status(403).json({
        success: false,
        message: "Insufficient permissions",
      });
      return;
    }

    next();
  };
};

export const loadOrg = [resolveOrganization];
export const loadOrgWithMembership = [resolveOrganization, attachMembership];

/**
 * Middleware to require system-level admin privileges.
 * Checks if the authenticated user has a configured system admin email.
 * System admins are managed via the SYSTEM_ADMIN_EMAILS environment variable
 * (comma-separated list of email addresses).
 */
export const requireSystemAdmin = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  if (!req.auth) {
    res.status(401).json({
      success: false,
      message: "Authentication required",
    });
    return;
  }

  const systemAdminEmails = (process.env.SYSTEM_ADMIN_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);

  if (systemAdminEmails.length === 0) {
    res.status(403).json({
      success: false,
      message: "System admin access not configured",
    });
    return;
  }

  if (!systemAdminEmails.includes(req.auth.email.toLowerCase())) {
    res.status(403).json({
      success: false,
      message: "Insufficient permissions: system admin access required",
    });
    return;
  }

  next();
};
