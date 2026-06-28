"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorMiddleware = void 0;
const app_error_1 = require("../errors/app.error");
const response_1 = require("@shared/http/response");
const logger_1 = __importDefault(require("@lib/logger"));
const errorMiddleware = (err, req, res, next) => {
    let error = err;
    // Normalize unknown errors
    if (!(error instanceof app_error_1.AppError)) {
        logger_1.default.error({
            type: "unexpected_error",
            message: error.message,
            stack: error.stack,
            path: req.path,
            method: req.method,
            ip: req.ip,
        }, "Unexpected error");
        error = new app_error_1.AppError("Internal Server Error", 500, false);
    }
    const appError = error;
    // Log only unexpected errors
    if (!appError.isOperational) {
        logger_1.default.error({
            type: "system_error",
            message: appError.message,
            stack: appError.stack,
            path: req.path,
            method: req.method,
        }, "System error");
    }
    const code = appError.statusCode === 400
        ? "VALIDATION_ERROR"
        : appError.statusCode === 401
            ? "UNAUTHORIZED"
            : appError.statusCode === 403
                ? "FORBIDDEN"
                : appError.statusCode === 404
                    ? "NOT_FOUND"
                    : appError.statusCode === 409
                        ? "CONFLICT"
                        : appError.statusCode === 429
                            ? "RATE_LIMITED"
                            : "INTERNAL_ERROR";
    response_1.HttpResponse.error(res, code, appError.message, appError.statusCode);
};
exports.errorMiddleware = errorMiddleware;
