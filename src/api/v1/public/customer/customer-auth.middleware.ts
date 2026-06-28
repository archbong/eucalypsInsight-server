// Middleware to authenticate customer JWT tokens from storefront clients
import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { HttpResponse } from "@shared/http/response";

const JWT_SECRET = process.env.JWT_ACCESS_SECRET || "dev-secret";

export interface CustomerAuthPayload {
  customerId: string;
  email: string;
  organizationId: string;
}

declare global {
  namespace Express {
    interface Request {
      customerAuth?: CustomerAuthPayload;
    }
  }
}

export function authenticateCustomer(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return HttpResponse.unauthorized(res, "Missing or invalid authorization token");
  }

  try {
    const token = header.slice(7);
    const payload = jwt.verify(token, JWT_SECRET) as CustomerAuthPayload;
    req.customerAuth = payload;
    next();
  } catch {
    return HttpResponse.unauthorized(res, "Invalid or expired token");
  }
}
