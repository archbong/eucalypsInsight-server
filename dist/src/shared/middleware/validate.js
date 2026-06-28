"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.validate = void 0;
const response_1 = require("@shared/http/response");
const zodFieldError_util_1 = require("@shared/utils/zodFieldError.util");
const zod_1 = require("zod");
function getObjectShape(schema) {
    // Direct ZodObject instance
    if (schema instanceof zod_1.ZodObject) {
        return schema._def.shape;
    }
    // In Zod v4, refined/transformed objects retain ZodObject in their traits
    const traits = schema._zod?.traits;
    if (traits && traits.has("ZodObject")) {
        return schema._def.shape;
    }
    return null;
}
const validate = (schema, source = "body") => (req, res, next) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
        return response_1.HttpResponse.badRequest(res, "Validation failed", (0, zodFieldError_util_1.zodFieldError)(result));
    }
    // Reject unknown keys for object schemas
    const shape = getObjectShape(schema);
    if (shape && req[source] && typeof req[source] === "object") {
        const allowedKeys = new Set(Object.keys(shape));
        const receivedKeys = Object.keys(req[source] || {});
        const unknownKeys = receivedKeys.filter((key) => !allowedKeys.has(key));
        if (unknownKeys.length > 0) {
            return response_1.HttpResponse.badRequest(res, `Unknown fields: ${unknownKeys.join(", ")}`, {
                unknownFields: unknownKeys,
            });
        }
    }
    req[source] = result.data;
    next();
};
exports.validate = validate;
