"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorResponse = exports.successResponse = void 0;
const successResponse = (data, meta) => ({
    success: true,
    data,
    error: null,
    ...(meta ? { meta } : {}),
});
exports.successResponse = successResponse;
const errorResponse = (code, message, details) => ({
    success: false,
    data: null,
    error: {
        code,
        message,
        ...(details ? { details } : {}),
    },
});
exports.errorResponse = errorResponse;
