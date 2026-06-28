"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.inventoryPolicy = void 0;
exports.inventoryPolicy = {
    canView: ["OWNER", "ADMIN", "STAFF"],
    canManage: ["OWNER", "ADMIN"],
};
