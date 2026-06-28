import { Request, Response, NextFunction } from "express";
import { AppError } from "../errors/app.error";
import { HttpResponse } from "@shared/http/response";
import logger from "@lib/logger";

export const errorMiddleware = (
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  let error = err;

  // Normalize unknown errors
  if (!(error instanceof AppError)) {
    logger.error(
      {
        type: "unexpected_error",
        message: error.message,
        stack: error.stack,
        path: req.path,
        method: req.method,
        ip: req.ip,
      },
      "Unexpected error",
    );
    error = new AppError("Internal Server Error", 500, false);
  }

  const appError = error as AppError;

  // Log only unexpected errors
  if (!appError.isOperational) {
    logger.error(
      {
        type: "system_error",
        message: appError.message,
        stack: appError.stack,
        path: req.path,
        method: req.method,
      },
      "System error",
    );
  }

  const code =
    appError.statusCode === 400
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

  HttpResponse.error(res, code, appError.message, appError.statusCode);
};
