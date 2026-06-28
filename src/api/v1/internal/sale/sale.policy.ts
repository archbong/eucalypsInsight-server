import { Request } from "express";

export const salePolicy = {

  canCreate(req: Request) {
    return ["OWNER", "ADMIN", "MEMBER"].includes(req.member?.role ?? "");
  },

  canView(req: Request) {
    return ["OWNER", "ADMIN", "MEMBER"].includes(req.member?.role ?? "");
  },

  canUpdateStatus(req: Request) {
    return ["OWNER", "ADMIN"].includes(req.member?.role ?? "");
  },

  canUpdatePayment(req: Request) {
    return ["OWNER", "ADMIN", "MEMBER"].includes(req.member?.role ?? "");
  },

  canCancel(req: Request) {
    return ["OWNER", "ADMIN"].includes(req.member?.role ?? "");
  },

  canViewStats(req: Request) {
    return ["OWNER", "ADMIN"].includes(req.member?.role ?? "");
  }
};