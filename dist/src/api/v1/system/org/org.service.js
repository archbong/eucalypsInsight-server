"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.orgService = void 0;
const crypto_1 = __importDefault(require("crypto"));
const prisma_1 = require("@lib/prisma");
const logger_1 = __importDefault(require("@lib/logger"));
const client_1 = require("@prisma/client");
const audit_service_1 = require("@v1/system/audit/audit.service");
exports.orgService = {
    async createOrg(input, userId) {
        const slugTaken = await prisma_1.prisma.organization.findUnique({
            where: { slug: input.slug },
        });
        if (slugTaken) {
            throw new Error("This slug is already taken");
        }
        const org = await prisma_1.prisma.organization.create({
            data: {
                name: input.name,
                slug: input.slug,
                description: input.description,
                email: input.email,
                contact: input.contact,
                location: input.location,
                country: input.country,
                members: {
                    create: {
                        userId,
                        role: client_1.Role.OWNER,
                    },
                },
            },
            include: {
                members: {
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
                },
            },
        });
        return org;
    },
    async getOrg(slug, userId) {
        const org = await prisma_1.prisma.organization.findUnique({
            where: { slug },
            include: {
                members: {
                    include: {
                        user: {
                            select: {
                                id: true,
                                email: true,
                                firstName: true,
                                lastName: true,
                                avatarUrl: true,
                            },
                        },
                    },
                },
                subscription: { include: { plan: true } },
            },
        });
        if (!org)
            throw new Error("Organization not found");
        const isMember = org.members.some((m) => m.userId === userId);
        if (!isMember)
            throw new Error("You do not have access to this organization");
        return org;
    },
    async getUserOrgs(userId) {
        return prisma_1.prisma.organization.findMany({
            where: {
                members: { some: { userId } },
            },
            include: {
                members: { select: { role: true, userId: true } },
                subscription: { include: { plan: true } },
            },
        });
    },
    async inviteMember(orgId, input, inviterId) {
        const inviter = await prisma_1.prisma.organizationMember.findUnique({
            where: {
                organizationId_userId: { organizationId: orgId, userId: inviterId },
            },
        });
        if (!inviter || !["OWNER", "ADMIN"].includes(inviter.role)) {
            throw new Error("You do not have permission to invite members");
        }
        const existingUser = await prisma_1.prisma.user.findUnique({
            where: { email: input.email },
        });
        if (existingUser) {
            const alreadyMember = await prisma_1.prisma.organizationMember.findUnique({
                where: {
                    organizationId_userId: {
                        organizationId: orgId,
                        userId: existingUser.id,
                    },
                },
            });
            if (alreadyMember)
                throw new Error("This user is already a member");
        }
        // Upsert invite (refresh if already pending)
        const token = crypto_1.default.randomBytes(32).toString("hex");
        const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 48); // 48 hours
        const invite = await prisma_1.prisma.invite.upsert({
            where: {
                organizationId_email: { organizationId: orgId, email: input.email },
            },
            update: { token, expiresAt, accepted: false, role: input.role },
            create: {
                organizationId: orgId,
                email: input.email,
                role: input.role,
                token,
                expiresAt,
            },
        });
        await audit_service_1.auditService.log({
            action: "INVITED",
            entity: "Invite",
            entityId: invite.id,
            organizationId: orgId,
            userId: inviterId,
            metadata: { invitedEmail: input.email, role: input.role },
        });
        // Send invite email
        const appUrl = process.env.APP_URL || "http://localhost:5173";
        const inviteLink = `${appUrl}/accept-invite?token=${invite.token}`;
        try {
            const { emailProvider } = await Promise.resolve().then(() => __importStar(require("src/modules/notifications/providers/email.provider")));
            await emailProvider.send({
                to: input.email,
                subject: "You've been invited to join an organization",
                html: `<p>You have been invited to join an organization on the SaaS Platform.</p><p>Click <a href="${inviteLink}">here</a> to accept the invitation. This link expires in 48 hours.</p>`,
            });
            logger_1.default.info({ type: "invite_email_sent", inviteId: invite.id }, "Invite email sent");
        }
        catch (emailErr) {
            logger_1.default.error({ err: emailErr, inviteId: invite.id }, "Failed to send invite email");
        }
        return invite;
    },
    async acceptInvite(token, userId) {
        const invite = await prisma_1.prisma.invite.findUnique({ where: { token } });
        if (!invite)
            throw new Error("Invite not found");
        if (invite.accepted)
            throw new Error("Invite has already been accepted");
        if (invite.expiresAt < new Date())
            throw new Error("Invite has expired");
        const user = await prisma_1.prisma.user.findUnique({ where: { id: userId } });
        if (!user)
            throw new Error("User not found");
        if (user.email !== invite.email)
            throw new Error("This invite was sent to a different email");
        const [member] = await prisma_1.prisma.$transaction([
            prisma_1.prisma.organizationMember.create({
                data: {
                    organizationId: invite.organizationId,
                    userId,
                    role: invite.role,
                },
            }),
            prisma_1.prisma.invite.update({
                where: { id: invite.id },
                data: { accepted: true },
            }),
        ]);
        await audit_service_1.auditService.log({
            action: "CREATED",
            entity: "OrganizationMember",
            entityId: member.id,
            organizationId: invite.organizationId,
            userId,
        });
        return member;
    },
    async updateMemberRole(orgId, targetUserId, input, requesterId) {
        const requester = await prisma_1.prisma.organizationMember.findUnique({
            where: {
                organizationId_userId: { organizationId: orgId, userId: requesterId },
            },
        });
        if (!requester || requester.role !== client_1.Role.OWNER) {
            throw new Error("Only the owner can change member roles");
        }
        if (targetUserId === requesterId) {
            throw new Error("You cannot change your own role");
        }
        return prisma_1.prisma.organizationMember.update({
            where: {
                organizationId_userId: { organizationId: orgId, userId: targetUserId },
            },
            data: { role: input.role },
        });
    },
    async removeMember(orgId, targetUserId, requesterId) {
        const requester = await prisma_1.prisma.organizationMember.findUnique({
            where: {
                organizationId_userId: { organizationId: orgId, userId: requesterId },
            },
        });
        if (!requester || !["OWNER", "ADMIN"].includes(requester.role)) {
            throw new Error("You do not have permission to remove members");
        }
        if (targetUserId === requesterId) {
            throw new Error("You cannot remove yourself");
        }
        await prisma_1.prisma.organizationMember.delete({
            where: {
                organizationId_userId: { organizationId: orgId, userId: targetUserId },
            },
        });
        await audit_service_1.auditService.log({
            action: "REMOVED",
            entity: "OrganizationMember",
            organizationId: orgId,
            userId: requesterId,
            metadata: { removedUserId: targetUserId },
        });
    },
    async getMembers(orgId, requesterId) {
        const requester = await prisma_1.prisma.organizationMember.findUnique({
            where: {
                organizationId_userId: { organizationId: orgId, userId: requesterId },
            },
        });
        if (!requester)
            throw new Error("Access denied");
        const members = await prisma_1.prisma.organizationMember.findMany({
            where: { organizationId: orgId },
            include: {
                user: {
                    select: {
                        id: true,
                        email: true,
                        firstName: true,
                        lastName: true,
                        avatarUrl: true,
                    },
                },
            },
            orderBy: { joinedAt: "asc" },
        });
        return members.map((m) => ({
            id: m.id,
            userId: m.userId,
            name: `${m.user.firstName} ${m.user.lastName}`.trim(),
            email: m.user.email,
            role: m.role,
            avatar: m.user.avatarUrl,
            status: m.joinedAt ? "active" : "pending",
            joinedAt: m.joinedAt?.toISOString(),
            invitedAt: m.invitedAt?.toISOString?.() ?? undefined,
            lastActive: m.lastActive?.toISOString?.() ?? undefined,
        }));
    },
    async getInvitations(orgId, requesterId) {
        const requester = await prisma_1.prisma.organizationMember.findUnique({
            where: {
                organizationId_userId: { organizationId: orgId, userId: requesterId },
            },
        });
        if (!requester || !["OWNER", "ADMIN"].includes(requester.role)) {
            throw new Error("Access denied");
        }
        const invites = await prisma_1.prisma.invite.findMany({
            where: { organizationId: orgId },
            include: {
                organization: {
                    select: {
                        members: {
                            where: { userId: requesterId },
                            select: { userId: true },
                        },
                    },
                },
            },
            orderBy: { createdAt: "desc" },
        });
        return invites.map((i) => ({
            id: i.id,
            email: i.email,
            role: i.role,
            invitedBy: { id: "", name: "" },
            invitedAt: i.createdAt.toISOString(),
            expiresAt: i.expiresAt.toISOString(),
            status: i.accepted
                ? "accepted"
                : i.expiresAt < new Date()
                    ? "expired"
                    : "pending",
        }));
    },
    async resendInvitation(orgId, inviteId, requesterId) {
        const requester = await prisma_1.prisma.organizationMember.findUnique({
            where: {
                organizationId_userId: { organizationId: orgId, userId: requesterId },
            },
        });
        if (!requester || !["OWNER", "ADMIN"].includes(requester.role)) {
            throw new Error("Access denied");
        }
        const invite = await prisma_1.prisma.invite.findUnique({ where: { id: inviteId } });
        if (!invite || invite.organizationId !== orgId)
            throw new Error("Invite not found");
        if (invite.accepted)
            throw new Error("Invite already accepted");
        const token = crypto_1.default.randomBytes(32).toString("hex");
        const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 48);
        const updated = await prisma_1.prisma.invite.update({
            where: { id: inviteId },
            data: { token, expiresAt },
        });
        // Send invite email on resend too
        const appUrl = process.env.APP_URL || "http://localhost:5173";
        const inviteLink = `${appUrl}/accept-invite?token=${updated.token}`;
        try {
            const { emailProvider } = await Promise.resolve().then(() => __importStar(require("src/modules/notifications/providers/email.provider")));
            await emailProvider.send({
                to: updated.email,
                subject: "You've been invited to join an organization",
                html: `<p>You have been invited to join an organization on the SaaS Platform.</p><p>Click <a href="${inviteLink}">here</a> to accept the invitation. This link expires in 48 hours.</p>`,
            });
        }
        catch (emailErr) {
            logger_1.default.error({ err: emailErr, inviteId: updated.id }, "Failed to send invite email");
        }
        return {
            id: updated.id,
            email: updated.email,
            role: updated.role,
            expiresAt: updated.expiresAt.toISOString(),
        };
    },
    async cancelInvitation(orgId, inviteId, requesterId) {
        const requester = await prisma_1.prisma.organizationMember.findUnique({
            where: {
                organizationId_userId: { organizationId: orgId, userId: requesterId },
            },
        });
        if (!requester || !["OWNER", "ADMIN"].includes(requester.role)) {
            throw new Error("Access denied");
        }
        const invite = await prisma_1.prisma.invite.findUnique({ where: { id: inviteId } });
        if (!invite || invite.organizationId !== orgId)
            throw new Error("Invite not found");
        await prisma_1.prisma.invite.delete({ where: { id: inviteId } });
        await audit_service_1.auditService.log({
            action: "REMOVED",
            entity: "Invite",
            entityId: inviteId,
            organizationId: orgId,
            userId: requesterId,
            metadata: { cancelledEmail: invite.email },
        });
    },
    async deleteOrg(orgId, userId) {
        const member = await prisma_1.prisma.organizationMember.findUnique({
            where: { organizationId_userId: { organizationId: orgId, userId } },
        });
        if (!member || member.role !== client_1.Role.OWNER) {
            throw new Error("Only the owner can delete this organization");
        }
        await prisma_1.prisma.organization.delete({ where: { id: orgId } });
        await audit_service_1.auditService.log({
            action: "REMOVED",
            entity: "OrganizationMember",
            organizationId: orgId,
            userId: userId,
            metadata: { removedUserId: userId },
        });
    },
};
