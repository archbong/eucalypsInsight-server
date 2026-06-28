// src/lib/request-logger.ts
import { Request, Response, NextFunction } from "express";
import logger from "./logger";

export const requestLogger = (req: Request, res: Response, next: NextFunction) => {
  const start = Date.now();

  res.on("finish", () => {
    const duration = Date.now() - start;
    logger.info({
      type: "http_request",
      method: req.method,
      url: req.originalUrl,
      statusCode: res.statusCode,
      duration: `${duration}ms`,
      contentLength: res.getHeader("content-length"),
      userAgent: req.get("user-agent"),
      ip: req.ip,
    });
  });

  next();
};
