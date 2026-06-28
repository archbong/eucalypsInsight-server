"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deploymentMetadata = exports.versionMiddleware = void 0;
const VERSION = process.env.APP_VERSION || "0.0.0";
const COMMIT_SHA = process.env.COMMIT_SHA || "unknown";
const BUILD_TIME = process.env.BUILD_TIME || new Date().toISOString();
const versionMiddleware = (req, res, next) => {
    res.setHeader("X-Served-By", `saas-api/${VERSION}`);
    res.setHeader("X-Commit-SHA", COMMIT_SHA);
    next();
};
exports.versionMiddleware = versionMiddleware;
exports.deploymentMetadata = {
    version: VERSION,
    commitSha: COMMIT_SHA,
    buildTime: BUILD_TIME,
    nodeVersion: process.version,
    environment: process.env.NODE_ENV || "development",
};
