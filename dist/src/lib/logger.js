"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const pino_1 = __importDefault(require("pino"));
const isProduction = process.env.NODE_ENV === "production";
const logger = (0, pino_1.default)({
    level: process.env.LOG_LEVEL || (isProduction ? "info" : "debug"),
    ...(isProduction
        ? {}
        : {
            transport: {
                target: "pino-pretty",
                options: {
                    colorize: true,
                    translateTime: "SYS:standard",
                    ignore: "pid,hostname",
                },
            },
        }),
    base: {
        env: process.env.NODE_ENV || "development",
    },
    serializers: {
        req: (req) => ({
            method: req.method,
            url: req.url,
        }),
        res: (res) => ({
            statusCode: res.statusCode,
        }),
        err: pino_1.default.stdSerializers.err,
        error: pino_1.default.stdSerializers.err,
    },
    redact: {
        paths: [
            "req.headers.authorization",
            "req.headers.cookie",
            'req.headers["x-api-key"]',
            "body.password",
            "body.token",
            "body.refreshToken",
        ],
        censor: "[REDACTED]",
    },
});
exports.default = logger;
