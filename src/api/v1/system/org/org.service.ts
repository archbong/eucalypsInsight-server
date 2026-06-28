import crypto from "crypto";
import { prisma } from "@lib/prisma";
import logger from "@lib/logger";
import type {
  CreateOrgInput,
  InviteMemberInput,
  AddMemberInput,
  UpdateMemberRoleInput,
} from "@v1/system/org/org.validator";
import { Role } from "@prisma/client";
import { auditService } from "@v1/system/audit/audit.service";

export const orgService = {
  async createOrg(input: CreateOrgInput, userId: string) {
    const slugTaken = await prisma.organization.findUnique({
      where: { slug: input.slug },
    });

    if (slugTaken) {
      throw new Error("This slug is already taken");
    }

    const org = await prisma.organization.create({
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
            role: Role.OWNER,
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
                organization: true,
              },
            },
          },
        },
      },
    });

    // ── Auto-generate default API key for the new organization ────────────
    const plainKey = `sk_${crypto.randomBytes(24).toString("hex")}`;
    const keyHash = crypto.createHash("sha256").update(plainKey).digest("hex");

    await prisma.apiKey.create({
      data: {
        keyHash,
        organizationId: org.id,
        name: "Default API Key",
      },
    });

    // Return org with the plain API key (shown only once at creation)
    return { ...org, apiKey: plainKey };
  },

  async getOrg(slug: string, userId: string) {
    const org = await prisma.organization.findUnique({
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

    if (!org) throw new Error("Organization not found");

    const isMember = org.members.some((m: any) => m.userId === userId);
    if (!isMember)
      throw new Error("You do not have access to this organization");

    return org;
  },

  async getUserOrgs(userId: string) {
    return prisma.organization.findMany({
      where: {
        members: { some: { userId } },
      },
      include: {
        members: { select: { role: true, userId: true } },
        subscription: { include: { plan: true } },
      },
    });
  },

  async inviteMember(
    orgId: string,
    input: InviteMemberInput,
    inviterId: string,
  ) {
    const inviter = await prisma.organizationMember.findUnique({
      where: {
        organizationId_userId: { organizationId: orgId, userId: inviterId },
      },
    });

    if (!inviter || !["OWNER", "ADMIN"].includes(inviter.role)) {
      throw new Error("You do not have permission to invite members");
    }

    const existingUser = await prisma.user.findUnique({
      where: { email: input.email },
    });
    if (existingUser) {
      const alreadyMember = await prisma.organizationMember.findUnique({
        where: {
          organizationId_userId: {
            organizationId: orgId,
            userId: existingUser.id,
          },
        },
      });
      if (alreadyMember) throw new Error("This user is already a member");
    }

    // Upsert invite (refresh if already pending)
    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 48); // 48 hours

    const invite = await prisma.invite.upsert({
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

    await auditService.log({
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
      const { emailProvider } =
        await import("src/modules/notifications/providers/email.provider");
      await emailProvider.send({
        to: input.email,
        subject: "You've been invited to join an organization",
        html: `<p>You have been invited to join an organization on the SaaS Platform.</p><p>Click <a href="${inviteLink}">here</a> to accept the invitation. This link expires in 48 hours.</p>`,
      });
      logger.info(
        { type: "invite_email_sent", inviteId: invite.id },
        "Invite email sent",
      );
    } catch (emailErr: any) {
      logger.error(
        { err: emailErr, inviteId: invite.id },
        "Failed to send invite email",
      );
    }
    return invite;
  },

  /** Directly add a member to the org (creates user account if doesn't exist) */
  async addMember(orgId: string, input: AddMemberInput, adderId: string) {
    const adder = await prisma.organizationMember.findUnique({
      where: {
        organizationId_userId: { organizationId: orgId, userId: adderId },
      },
    });

    if (!adder || !["OWNER", "ADMIN"].includes(adder.role)) {
      throw new Error("You do not have permission to add members");
    }

    // Find or create the user account
    let user = await prisma.user.findUnique({
      where: { email: input.email },
    });

    const generatedPassword = !input.password
      ? crypto.randomBytes(12).toString("hex")
      : undefined;

    if (!user) {
      const bcrypt = await import("bcryptjs");
      const hashedPassword = await bcrypt.hash(
        input.password || generatedPassword!,
        12,
      );

      user = await prisma.user.create({
        data: {
          email: input.email,
          firstName: input.firstName,
          lastName: input.lastName,
          hashedPassword,
          emailVerified: true, // Added by admin, pre-verified
          forcePasswordReset: !input.password, // Must reset if auto-generated
        },
      });
    } else {
      // User exists — check if already a member
      const alreadyMember = await prisma.organizationMember.findUnique({
        where: {
          organizationId_userId: {
            organizationId: orgId,
            userId: user.id,
          },
        },
      });
      if (alreadyMember) throw new Error("This user is already a member");
    }

    const member = await prisma.organizationMember.create({
      data: {
        organizationId: orgId,
        userId: user.id,
        role: input.role,
      },
    });

    await auditService.log({
      action: "CREATED",
      entity: "member",
      entityId: member.id,
      organizationId: orgId,
      userId: adderId,
      metadata: {
        addedEmail: input.email,
        role: input.role,
        wasNewUser: !input.password,
      },
    });

    return {
      ...member,
      user: {
        id: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
      },
      generatedPassword: generatedPassword || null,
    };
  },

  async acceptInvite(token: string, userId: string) {
    const invite = await prisma.invite.findUnique({ where: { token } });

    if (!invite) throw new Error("Invite not found");
    if (invite.accepted) throw new Error("Invite has already been accepted");
    if (invite.expiresAt < new Date()) throw new Error("Invite has expired");

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new Error("User not found");
    if (user.email !== invite.email)
      throw new Error("This invite was sent to a different email");

    const [member] = await prisma.$transaction([
      prisma.organizationMember.create({
        data: {
          organizationId: invite.organizationId,
          userId,
          role: invite.role,
        },
      }),
      prisma.invite.update({
        where: { id: invite.id },
        data: { accepted: true },
      }),
    ]);

    await auditService.log({
      action: "CREATED",
      entity: "OrganizationMember",
      entityId: member.id,
      organizationId: invite.organizationId,
      userId,
    });

    return member;
  },

  async updateMemberRole(
    orgId: string,
    targetUserId: string,
    input: UpdateMemberRoleInput,
    requesterId: string,
  ) {
    const requester = await prisma.organizationMember.findUnique({
      where: {
        organizationId_userId: { organizationId: orgId, userId: requesterId },
      },
    });

    if (!requester || requester.role !== Role.OWNER) {
      throw new Error("Only the owner can change member roles");
    }

    if (targetUserId === requesterId) {
      throw new Error("You cannot change your own role");
    }

    return prisma.organizationMember.update({
      where: {
        organizationId_userId: { organizationId: orgId, userId: targetUserId },
      },
      data: { role: input.role },
    });
  },

  async removeMember(orgId: string, targetUserId: string, requesterId: string) {
    const requester = await prisma.organizationMember.findUnique({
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

    await prisma.organizationMember.delete({
      where: {
        organizationId_userId: { organizationId: orgId, userId: targetUserId },
      },
    });

    await auditService.log({
      action: "REMOVED",
      entity: "OrganizationMember",
      organizationId: orgId,
      userId: requesterId,
      metadata: { removedUserId: targetUserId },
    });
  },

  async getMembers(orgId: string, requesterId: string) {
    const requester = await prisma.organizationMember.findUnique({
      where: {
        organizationId_userId: { organizationId: orgId, userId: requesterId },
      },
    });
    if (!requester) throw new Error("Access denied");

    const members = await prisma.organizationMember.findMany({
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
      invitedAt: (m as any).invitedAt?.toISOString?.() ?? undefined,
      lastActive: (m as any).lastActive?.toISOString?.() ?? undefined,
    }));
  },

  async getInvitations(orgId: string, requesterId: string) {
    const requester = await prisma.organizationMember.findUnique({
      where: {
        organizationId_userId: { organizationId: orgId, userId: requesterId },
      },
    });
    if (!requester || !["OWNER", "ADMIN"].includes(requester.role)) {
      throw new Error("Access denied");
    }

    const invites = await prisma.invite.findMany({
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
          : ("pending" as const),
    }));
  },

  async resendInvitation(orgId: string, inviteId: string, requesterId: string) {
    const requester = await prisma.organizationMember.findUnique({
      where: {
        organizationId_userId: { organizationId: orgId, userId: requesterId },
      },
    });
    if (!requester || !["OWNER", "ADMIN"].includes(requester.role)) {
      throw new Error("Access denied");
    }

    const invite = await prisma.invite.findUnique({ where: { id: inviteId } });
    if (!invite || invite.organizationId !== orgId)
      throw new Error("Invite not found");
    if (invite.accepted) throw new Error("Invite already accepted");

    const token = crypto.randomBytes(32).toString("hex");
    const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 48);

    const updated = await prisma.invite.update({
      where: { id: inviteId },
      data: { token, expiresAt },
    });

    // Send invite email on resend too
    const appUrl = process.env.APP_URL || "http://localhost:5173";
    const inviteLink = `${appUrl}/accept-invite?token=${updated.token}`;
    try {
      const { emailProvider } =
        await import("src/modules/notifications/providers/email.provider");
      await emailProvider.send({
        to: updated.email,
        subject: "You've been invited to join an organization",
        html: `<p>You have been invited to join an organization on the SaaS Platform.</p><p>Click <a href="${inviteLink}">here</a> to accept the invitation. This link expires in 48 hours.</p>`,
      });
    } catch (emailErr: any) {
      logger.error(
        { err: emailErr, inviteId: updated.id },
        "Failed to send invite email",
      );
    }

    return {
      id: updated.id,
      email: updated.email,
      role: updated.role,
      expiresAt: updated.expiresAt.toISOString(),
    };
  },

  async cancelInvitation(orgId: string, inviteId: string, requesterId: string) {
    const requester = await prisma.organizationMember.findUnique({
      where: {
        organizationId_userId: { organizationId: orgId, userId: requesterId },
      },
    });
    if (!requester || !["OWNER", "ADMIN"].includes(requester.role)) {
      throw new Error("Access denied");
    }

    const invite = await prisma.invite.findUnique({ where: { id: inviteId } });
    if (!invite || invite.organizationId !== orgId)
      throw new Error("Invite not found");

    await prisma.invite.delete({ where: { id: inviteId } });

    await auditService.log({
      action: "REMOVED",
      entity: "Invite",
      entityId: inviteId,
      organizationId: orgId,
      userId: requesterId,
      metadata: { cancelledEmail: invite.email },
    });
  },

  async deleteOrg(orgId: string, userId: string) {
    const member = await prisma.organizationMember.findUnique({
      where: { organizationId_userId: { organizationId: orgId, userId } },
    });

    if (!member || member.role !== Role.OWNER) {
      throw new Error("Only the owner can delete this organization");
    }

    await prisma.organization.delete({ where: { id: orgId } });

    await auditService.log({
      action: "REMOVED",
      entity: "OrganizationMember",
      organizationId: orgId,
      userId: userId,
      metadata: { removedUserId: userId },
    });
  },
};
