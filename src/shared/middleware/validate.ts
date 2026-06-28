import { HttpResponse } from "@shared/http/response";
import { zodFieldError } from "@shared/utils/zodFieldError.util";
import { Request, Response, NextFunction } from "express";
import { ZodType, ZodObject } from "zod";

function getObjectShape(schema: ZodType): Record<string, any> | null {
  // Direct ZodObject instance
  if (schema instanceof ZodObject) {
    return (schema as any)._def.shape as Record<string, any>;
  }
  // In Zod v4, refined/transformed objects retain ZodObject in their traits
  const traits: Set<string> = (schema as any)._zod?.traits;
  if (traits && traits.has("ZodObject")) {
    return (schema as any)._def.shape as Record<string, any>;
  }
  return null;
}

export const validate =
  (schema: ZodType, source: "body" | "query" = "body") =>
  (req: Request, res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[source]);

    if (!result.success) {
      return HttpResponse.badRequest(
        res,
        "Validation failed",
        zodFieldError(result),
      );
    }

    // Reject unknown keys for object schemas
    const shape = getObjectShape(schema);
    if (shape && req[source] && typeof req[source] === "object") {
      const allowedKeys = new Set(Object.keys(shape));
      const receivedKeys = Object.keys(req[source] || {});
      const unknownKeys = receivedKeys.filter((key) => !allowedKeys.has(key));

      if (unknownKeys.length > 0) {
        return HttpResponse.badRequest(
          res,
          `Unknown fields: ${unknownKeys.join(", ")}`,
          {
            unknownFields: unknownKeys,
          },
        );
      }
    }

    req[source] = result.data;
    next();
  };
