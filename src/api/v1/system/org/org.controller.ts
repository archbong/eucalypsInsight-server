import { Request, Response, NextFunction } from "express";
import { orgService } from "./org.service";
import {
  createOrgSchema,
  inviteMemberSchema,
  addMemberSchema,
  updateMemberRoleSchema,
  acceptInviteSchema,
} from "@v1/system/org/org.validator";
import { HttpResponse } from "@shared/http/response";

export const orgController = {
  async createOrg(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    const result = createOrgSchema.safeParse(req.body);

    if (!result.success) {
      res
        .status(400)
        .json({ success: false, errors: result.error.flatten().fieldErrors });
      return;
    }

    try {
      const org = await orgService.createOrg(result.data, req.auth!.userId);
      res.status(201).json({ success: true, data: org });
    } catch (err: any) {
      res.status(409).json({ success: false, message: err.message });
    }
  },

  async getOrg(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const org = await orgService.getOrg(
        req.params.slug as string,
        req.auth!.userId,
      );
      res.status(200).json({ success: true, data: org });
    } catch (err: any) {
      res.status(404).json({ success: false, message: err.message });
    }
  },

  async getUserOrgs(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const orgs = await orgService.getUserOrgs(req.auth!.userId);
      res.status(200).json({ success: true, data: orgs });
    } catch (err: any) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  async inviteMember(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    const result = inviteMemberSchema.safeParse(req.body);
    if (!result.success) {
      res
        .status(400)
        .json({ success: false, errors: result.error.flatten().fieldErrors });
      return;
    }
    try {
      const invite = await orgService.inviteMember(
        (req as any).org.id,
        result.data,
        req.auth!.userId,
      );
      res.status(201).json({ success: true, data: invite });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message });
    }
  },

  async acceptInvite(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    const result = acceptInviteSchema.safeParse(req.body);
    if (!result.success) {
      res
        .status(400)
        .json({ success: false, errors: result.error.flatten().fieldErrors });
      return;
    }

    try {
      const member = await orgService.acceptInvite(
        result.data.token,
        req.auth!.userId,
      );
      res.status(200).json({ success: true, data: member });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message });
    }
  },

  async updateMemberRole(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    const result = updateMemberRoleSchema.safeParse(req.body);
    if (!result.success) {
      res
        .status(400)
        .json({ success: false, errors: result.error.flatten().fieldErrors });
      return;
    }

    try {
      const member = await orgService.updateMemberRole(
        (req as any).org.id,
        req.params.userId as string,
        result.data,
        req.auth!.userId,
      );
      res.status(200).json({ success: true, data: member });
    } catch (err: any) {
      res.status(403).json({ success: false, message: err.message });
    }
  },

  async removeMember(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      await orgService.removeMember(
        (req as any).org.id,
        req.params.userId as string,
        req.auth!.userId,
      );
      res.status(200).json({ success: true, message: "Member removed" });
    } catch (err: any) {
      res.status(403).json({ success: false, message: err.message });
    }
  },

  async getMembers(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const members = await orgService.getMembers(
        (req as any).org.id,
        req.auth!.userId,
      );
      res.status(200).json({ success: true, data: members });
    } catch (err: any) {
      res.status(403).json({ success: false, message: err.message });
    }
  },

  async addMember(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    const result = addMemberSchema.safeParse(req.body);
    if (!result.success) {
      res
        .status(400)
        .json({ success: false, errors: result.error.flatten().fieldErrors });
      return;
    }
    try {
      const member = await orgService.addMember(
        (req as any).org.id,
        result.data,
        req.auth!.userId,
      );
      res.status(201).json({ success: true, data: member });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message });
    }
  },

  async getInvitations(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const invitations = await orgService.getInvitations(
        (req as any).org.id,
        req.auth!.userId,
      );
      res.status(200).json({ success: true, data: invitations });
    } catch (err: any) {
      res.status(403).json({ success: false, message: err.message });
    }
  },

  async resendInvitation(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      const invite = await orgService.resendInvitation(
        (req as any).org.id,
        req.params.inviteId as string,
        req.auth!.userId,
      );
      res.status(200).json({ success: true, data: invite });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message });
    }
  },

  async cancelInvitation(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      await orgService.cancelInvitation(
        (req as any).org.id,
        req.params.inviteId as string,
        req.auth!.userId,
      );
      res.status(200).json({ success: true, message: "Invitation cancelled" });
    } catch (err: any) {
      res.status(400).json({ success: false, message: err.message });
    }
  },

  async deleteOrg(
    req: Request,
    res: Response,
    next: NextFunction,
  ): Promise<void> {
    try {
      await orgService.deleteOrg((req as any).org.id, req.auth!.userId);
      res
        .status(200)
        .json({ success: true, message: "Organization deleted successfully" });
    } catch (err: any) {
      res.status(403).json({ success: false, message: err.message });
    }
  },
};
