import { Request, Response, NextFunction } from "express";

const VERSION = process.env.APP_VERSION || "0.0.0";
const COMMIT_SHA = process.env.COMMIT_SHA || "unknown";
const BUILD_TIME =
  process.env.BUILD_TIME || new Date().toISOString();

export const versionMiddleware = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  res.setHeader("X-Served-By", `saas-api/${VERSION}`);
  res.setHeader("X-Commit-SHA", COMMIT_SHA);
  next();
};

export const deploymentMetadata = {
  version: VERSION,
  commitSha: COMMIT_SHA,
  buildTime: BUILD_TIME,
  nodeVersion: process.version,
  environment: process.env.NODE_ENV || "development",
};
