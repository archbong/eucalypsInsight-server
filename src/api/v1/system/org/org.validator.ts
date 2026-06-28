import { z } from "zod";
import { Role } from "@prisma/client";

export const createOrgSchema = z.object({
  name: z.string().min(2, "Organization name must be at least 2 characters"),
  slug: z
    .string()
    .min(2, "Slug must be at least 2 characters")
    .regex(
      /^[a-z0-9-]+$/,
      "Slug can only contain lowercase letters, numbers, and hyphens",
    ),
  description: z
    .string()
    .min(2, "Organization description must be at least 2 characters"),
  email: z.email("Invalid email address"),
  contact: z
    .string()
    .min(14, "Organizational contact must be in this format (+2348101155511)"),
  location: z
    .string()
    .min(2, "Organizational location must be at least 2 character"),
  industry: z.string().max(100, "Industry is too long").optional(),
  country: z
    .string()
    .min(2, "Organizational country mist be at least 2 character"),
});

export const updateOrgSchema = z.object({
  name: z.string().min(2, "Organization name must be at least 2 characters"),
  slug: z
    .string()
    .min(2, "Slug must be at least 2 characters")
    .regex(
      /^[a-z0-9-]+$/,
      "Slug can only contain lowercase letters, numbers, and hyphens",
    ),
  description: z
    .string()
    .min(2, "Organization description must be at least 2 characters"),
  email: z.email("Invalid email address"),
  contact: z
    .string()
    .min(14, "Organizational contact must be in this format (+2348101155511)"),
  location: z
    .string()
    .min(2, "Organizational location must be at least 2 character"),
  country: z
    .string()
    .min(2, "Organizational country mist be at least 2 character"),
});

export const inviteMemberSchema = z.object({
  email: z.email("Invalid email address"),
  role: z.enum(Role).default("MEMBER"),
});

export const addMemberSchema = z.object({
  email: z.email("Invalid email address"),
  firstName: z.string().min(1, "First name is required"),
  lastName: z.string().min(1, "Last name is required"),
  role: z.enum(Role).default("MEMBER"),
  password: z.string().min(8).optional(),
});

export const updateMemberRoleSchema = z.object({
  role: z.enum(Role),
});

export const acceptInviteSchema = z.object({
  token: z.string().min(1, "Invite token is requred"),
});

export type CreateOrgInput = z.infer<typeof createOrgSchema>;
export type UpdateOrgInput = z.infer<typeof updateOrgSchema>;
export type InviteMemberInput = z.infer<typeof inviteMemberSchema>;
export type AddMemberInput = z.infer<typeof addMemberSchema>;
export type UpdateMemberRoleInput = z.infer<typeof updateMemberRoleSchema>;
