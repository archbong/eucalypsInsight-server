"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.customerPolicy = void 0;
exports.customerPolicy = {
    canCreate(req) {
        return ["OWNER", "ADMIN", "MEMBER"].includes(req.member?.role ?? "");
    },
    canUpdate(req) {
        return ["OWNER", "ADMIN"].includes(req.member?.role ?? "");
    },
    canDelete(req) {
        return ["OWNER", "ADMIN"].includes(req.member?.role ?? "");
    },
    canView(req) {
        return true; // any authenticated org member
    },
    canViewStats(req) {
        return true;
    }
};
