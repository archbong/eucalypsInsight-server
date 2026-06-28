"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.orgController = void 0;
const org_service_1 = require("./org.service");
const org_validator_1 = require("@v1/system/org/org.validator");
exports.orgController = {
    async createOrg(req, res, next) {
        const result = org_validator_1.createOrgSchema.safeParse(req.body);
        if (!result.success) {
            res
                .status(400)
                .json({ success: false, errors: result.error.flatten().fieldErrors });
            return;
        }
        try {
            const org = await org_service_1.orgService.createOrg(result.data, req.auth.userId);
            res.status(201).json({ success: true, data: org });
        }
        catch (err) {
            res.status(409).json({ success: false, message: err.message });
        }
    },
    async getOrg(req, res, next) {
        try {
            const org = await org_service_1.orgService.getOrg(req.params.slug, req.auth.userId);
            res.status(200).json({ success: true, data: org });
        }
        catch (err) {
            res.status(404).json({ success: false, message: err.message });
        }
    },
    async getUserOrgs(req, res, next) {
        try {
            const orgs = await org_service_1.orgService.getUserOrgs(req.auth.userId);
            res.status(200).json({ success: true, data: orgs });
        }
        catch (err) {
            res.status(500).json({ success: false, message: err.message });
        }
    },
    async inviteMember(req, res, next) {
        const result = org_validator_1.inviteMemberSchema.safeParse(req.body);
        if (!result.success) {
            res
                .status(400)
                .json({ success: false, errors: result.error.flatten().fieldErrors });
            return;
        }
        try {
            const invite = await org_service_1.orgService.inviteMember(req.org.id, result.data, req.auth.userId);
            res.status(201).json({ success: true, data: invite });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message });
        }
    },
    async acceptInvite(req, res, next) {
        const result = org_validator_1.acceptInviteSchema.safeParse(req.body);
        if (!result.success) {
            res
                .status(400)
                .json({ success: false, errors: result.error.flatten().fieldErrors });
            return;
        }
        try {
            const member = await org_service_1.orgService.acceptInvite(result.data.token, req.auth.userId);
            res.status(200).json({ success: true, data: member });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message });
        }
    },
    async updateMemberRole(req, res, next) {
        const result = org_validator_1.updateMemberRoleSchema.safeParse(req.body);
        if (!result.success) {
            res
                .status(400)
                .json({ success: false, errors: result.error.flatten().fieldErrors });
            return;
        }
        try {
            const member = await org_service_1.orgService.updateMemberRole(req.org.id, req.params.userId, result.data, req.auth.userId);
            res.status(200).json({ success: true, data: member });
        }
        catch (err) {
            res.status(403).json({ success: false, message: err.message });
        }
    },
    async removeMember(req, res, next) {
        try {
            await org_service_1.orgService.removeMember(req.org.id, req.params.userId, req.auth.userId);
            res.status(200).json({ success: true, message: "Member removed" });
        }
        catch (err) {
            res.status(403).json({ success: false, message: err.message });
        }
    },
    async getMembers(req, res, next) {
        try {
            const members = await org_service_1.orgService.getMembers(req.org.id, req.auth.userId);
            res.status(200).json({ success: true, data: members });
        }
        catch (err) {
            res.status(403).json({ success: false, message: err.message });
        }
    },
    async getInvitations(req, res, next) {
        try {
            const invitations = await org_service_1.orgService.getInvitations(req.org.id, req.auth.userId);
            res.status(200).json({ success: true, data: invitations });
        }
        catch (err) {
            res.status(403).json({ success: false, message: err.message });
        }
    },
    async resendInvitation(req, res, next) {
        try {
            const invite = await org_service_1.orgService.resendInvitation(req.org.id, req.params.inviteId, req.auth.userId);
            res.status(200).json({ success: true, data: invite });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message });
        }
    },
    async cancelInvitation(req, res, next) {
        try {
            await org_service_1.orgService.cancelInvitation(req.org.id, req.params.inviteId, req.auth.userId);
            res.status(200).json({ success: true, message: "Invitation cancelled" });
        }
        catch (err) {
            res.status(400).json({ success: false, message: err.message });
        }
    },
    async deleteOrg(req, res, next) {
        try {
            await org_service_1.orgService.deleteOrg(req.org.id, req.auth.userId);
            res
                .status(200)
                .json({ success: true, message: "Organization deleted successfully" });
        }
        catch (err) {
            res.status(403).json({ success: false, message: err.message });
        }
    },
};
