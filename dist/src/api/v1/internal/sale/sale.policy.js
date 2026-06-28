"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.salePolicy = void 0;
exports.salePolicy = {
    canCreate(req) {
        return ["OWNER", "ADMIN", "MEMBER"].includes(req.member?.role ?? "");
    },
    canView(req) {
        return ["OWNER", "ADMIN", "MEMBER"].includes(req.member?.role ?? "");
    },
    canUpdateStatus(req) {
        return ["OWNER", "ADMIN"].includes(req.member?.role ?? "");
    },
    canUpdatePayment(req) {
        return ["OWNER", "ADMIN", "MEMBER"].includes(req.member?.role ?? "");
    },
    canCancel(req) {
        return ["OWNER", "ADMIN"].includes(req.member?.role ?? "");
    },
    canViewStats(req) {
        return ["OWNER", "ADMIN"].includes(req.member?.role ?? "");
    }
};
