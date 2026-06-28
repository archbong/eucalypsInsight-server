"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.requestTracing = void 0;
const uuid_1 = require("uuid");
const logger_1 = __importDefault(require("./logger"));
const requestTracing = (req, res, next) => {
    const requestId = (0, uuid_1.v4)();
    req.requestId = requestId;
    res.setHeader("x-request-id", requestId);
    const start = Date.now();
    res.on("finish", () => {
        const duration = Date.now() - start;
        logger_1.default.info({
            type: "request",
            requestId,
            method: req.method,
            url: req.originalUrl || req.url,
            statusCode: res.statusCode,
            durationMs: duration,
            contentLength: res.getHeader("content-length"),
            userAgent: req.get("user-agent"),
            ip: req.ip,
            orgSlug: req.org?.slug,
            userId: req.auth?.userId,
        });
    });
    next();
};
exports.requestTracing = requestTracing;
