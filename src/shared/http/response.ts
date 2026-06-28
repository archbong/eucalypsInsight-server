import { Response } from "express";

export interface ApiResponse<T = any> {
  success: boolean;
  data: T | null;
  error: {
    code: string;
    message: string;
    details?: any;
  } | null;
  meta?: {
    page?: number;
    limit?: number;
    total?: number;
    totalPages?: number;
  };
}

export const HttpResponse = {
  success<T>(res: Response, data: T, message = "Success", status = 200) {
    const response: ApiResponse<T> = {
      success: true,
      data,
      error: null,
    };
    return res.status(status).json(response);
  },

  successWithMeta<T>(
    res: Response,
    data: T[],
    meta: { page: number; limit: number; total: number },
    status = 200,
  ) {
    const totalPages = Math.ceil(meta.total / meta.limit);
    const response: ApiResponse<T[]> = {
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

  created<T>(res: Response, data: T, message = "Created successfully") {
    const response: ApiResponse<T> = {
      success: true,
      data,
      error: null,
    };
    return res.status(201).json(response);
  },

  error(
    res: Response,
    code = "INTERNAL_ERROR",
    message = "Something went wrong",
    status = 500,
    details?: any,
  ) {
    const response: ApiResponse = {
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

  badRequest(res: Response, message = "Bad request", errors?: any) {
    return HttpResponse.error(res, "VALIDATION_ERROR", message, 400, errors);
  },

  notFound(res: Response, message = "Resource not found") {
    return HttpResponse.error(res, "NOT_FOUND", message, 404);
  },

  forbidden(res: Response, message = "Forbidden") {
    return HttpResponse.error(res, "FORBIDDEN", message, 403);
  },

  unauthorized(res: Response, message = "Unauthorized") {
    return HttpResponse.error(res, "UNAUTHORIZED", message, 401);
  },

  conflict(res: Response, message = "Resource already exists") {
    return HttpResponse.error(res, "CONFLICT", message, 409);
  },
};
