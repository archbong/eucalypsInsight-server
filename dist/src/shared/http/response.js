"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HttpResponse = void 0;
exports.HttpResponse = {
    success(res, data, message = "Success", status = 200) {
        const response = {
            success: true,
            data,
            error: null,
        };
        return res.status(status).json(response);
    },
    successWithMeta(res, data, meta, status = 200) {
        const totalPages = Math.ceil(meta.total / meta.limit);
        const response = {
            success: true,
            data,
            error: null,
            meta: {
                page: meta.page,
                limit: meta.limit,
                total: meta.total,
                totalPages,
            },
        };
        return res.status(status).json(response);
    },
    created(res, data, message = "Created successfully") {
        const response = {
            success: true,
            data,
            error: null,
        };
        return res.status(201).json(response);
    },
    error(res, code = "INTERNAL_ERROR", message = "Something went wrong", status = 500, details) {
        const response = {
            success: false,
            data: null,
            error: {
                code,
                message,
                details,
            },
        };
        return res.status(status).json(response);
    },
    badRequest(res, message = "Bad request", errors) {
        return exports.HttpResponse.error(res, "VALIDATION_ERROR", message, 400, errors);
    },
    notFound(res, message = "Resource not found") {
        return exports.HttpResponse.error(res, "NOT_FOUND", message, 404);
    },
    forbidden(res, message = "Forbidden") {
        return exports.HttpResponse.error(res, "FORBIDDEN", message, 403);
    },
    unauthorized(res, message = "Unauthorized") {
        return exports.HttpResponse.error(res, "UNAUTHORIZED", message, 401);
    },
    conflict(res, message = "Resource already exists") {
        return exports.HttpResponse.error(res, "CONFLICT", message, 409);
    },
};
