"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getPagination = void 0;
const getPagination = (query) => {
    const page = Math.max(parseInt(query.page) || 1, 1);
    const limit = Math.min(parseInt(query.limit) || 10, 100);
    return {
        skip: (page - 1) * limit,
        take: limit,
        page,
        limit,
    };
};
exports.getPagination = getPagination;
