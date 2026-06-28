import { Request, Response, NextFunction } from "express";

// Strip potentially dangerous HTML/script tags from string fields
function sanitizeValue(value: any, depth = 0): any {
  if (depth > 10) return value; // Prevent stack overflow
  if (typeof value === "string") {
    // Remove script tags
    return value
      .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
      .replace(/on\w+="[^"]*"/gi, "")
      .replace(/on\w+='[^']*'/gi, "")
      .replace(/javascript:/gi, "");
  }
  if (Array.isArray(value)) {
    return value.map((v) => sanitizeValue(v, depth + 1));
  }
  if (value && typeof value === "object") {
    const sanitized: Record<string, any> = {};
    for (const [key, val] of Object.entries(value)) {
      sanitized[key] = sanitizeValue(val, depth + 1);
    }
    return sanitized;
  }
  return value;
}

// Middleware to sanitize request body
export const sanitizeBody = (req: Request, res: Response, next: NextFunction) => {
  if (req.body) {
    req.body = sanitizeValue(req.body);
  }
  next();
};

// Middleware to sanitize request query
export const sanitizeQuery = (req: Request, res: Response, next: NextFunction) => {
  if (req.query) {
    req.query = sanitizeValue(req.query);
  }
  next();
};
