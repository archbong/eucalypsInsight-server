"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.acceptInviteSchema = exports.updateMemberRoleSchema = exports.inviteMemberSchema = exports.updateOrgSchema = exports.createOrgSchema = void 0;
const zod_1 = require("zod");
const client_1 = require("@prisma/client");
exports.createOrgSchema = zod_1.z.object({
    name: zod_1.z.string().min(2, "Organization name must be at least 2 characters"),
    slug: zod_1.z
        .string()
        .min(2, "Slug must be at least 2 characters")
        .regex(/^[a-z0-9-]+$/, "Slug can only contain lowercase letters, numbers, and hyphens"),
    description: zod_1.z.string().min(2, "Organization description must be at least 2 characters"),
    email: zod_1.z.email("Invalid email address"),
    contact: zod_1.z.string().min(14, "Organizational contact must be in this format (+2348101155511)"),
    location: zod_1.z.string().min(2, "Organizational location must be at least 2 character"),
    country: zod_1.z.string().min(2, "Organizational country mist be at least 2 character")
});
exports.updateOrgSchema = zod_1.z.object({
    name: zod_1.z.string().min(2, "Organization name must be at least 2 characters"),
    slug: zod_1.z
        .string()
        .min(2, "Slug must be at least 2 characters")
        .regex(/^[a-z0-9-]+$/, "Slug can only contain lowercase letters, numbers, and hyphens"),
    description: zod_1.z.string().min(2, "Organization description must be at least 2 characters"),
    email: zod_1.z.email("Invalid email address"),
    contact: zod_1.z.string().min(14, "Organizational contact must be in this format (+2348101155511)"),
    location: zod_1.z.string().min(2, "Organizational location must be at least 2 character"),
    country: zod_1.z.string().min(2, "Organizational country mist be at least 2 character")
});
exports.inviteMemberSchema = zod_1.z.object({
    email: zod_1.z.email("Invalid email address"),
    role: zod_1.z.enum(client_1.Role).default("MEMBER"),
});
exports.updateMemberRoleSchema = zod_1.z.object({
    role: zod_1.z.enum(client_1.Role),
});
exports.acceptInviteSchema = zod_1.z.object({
    token: zod_1.z.string().min(1, "Invite token is requred"),
});
