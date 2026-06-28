"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.requireSystemAdmin = exports.loadOrgWithMembership = exports.loadOrg = exports.requireRole = exports.attachMembership = void 0;
const prisma_1 = require("@lib/prisma");
const app_error_1 = require("@shared/errors/app.error");
const resolveOrganization = async (req, res, next) => {
    const slug = req.params.slug;
    if (!slug) {
        res.status(400).json({
            success: false,
            message: "Organization slug missing in url",
        });
        return;
    }
    const org = await prisma_1.prisma.organization.findUnique({
        where: { slug },
    });
    if (!org) {
        return next(new app_error_1.AppError("Organization not found", 404, true));
    }
    req.org = org;
    next();
};
const attachMembership = async (req, res, next) => {
    const org = req.org;
    const member = await prisma_1.prisma.organizationMember.findUnique({
        where: {
            organizationId_userId: {
                organizationId: org.id,
                userId: req.auth.userId,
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
exports.attachMembership = attachMembership;
const requireRole = (...roles) => {
    return (req, res, next) => {
        if (!req.member || !roles.includes(req.member.role)) {
            res.status(403).json({
                success: false,
                message: "Insufficient permissions",
            });
            return;
        }
        next();
    };
};
exports.requireRole = requireRole;
exports.loadOrg = [resolveOrganization];
exports.loadOrgWithMembership = [resolveOrganization, exports.attachMembership];
/**
 * Middleware to require system-level admin privileges.
 * Checks if the authenticated user has a configured system admin email.
 * System admins are managed via the SYSTEM_ADMIN_EMAILS environment variable
 * (comma-separated list of email addresses).
 */
const requireSystemAdmin = (req, res, next) => {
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
exports.requireSystemAdmin = requireSystemAdmin;
