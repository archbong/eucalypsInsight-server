import { Request } from "express";

export const customerPolicy = {

  canCreate(req: Request) {
    return ["OWNER", "ADMIN", "MEMBER"].includes(req.member?.role ?? "");
  },

  canUpdate(req: Request) {
    return ["OWNER", "ADMIN"].includes(req.member?.role ?? "");
  },

  canDelete(req: Request) {
    return ["OWNER", "ADMIN"].includes(req.member?.role ?? "");
  },

  canView(req: Request) {
    return true; // any authenticated org member
  },

  canViewStats(req: Request) {
    return true;
  }
};