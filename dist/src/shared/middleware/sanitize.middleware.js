"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sanitizeQuery = exports.sanitizeBody = void 0;
// Strip potentially dangerous HTML/script tags from string fields
function sanitizeValue(value, depth = 0) {
    if (depth > 10)
        return value; // Prevent stack overflow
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
        const sanitized = {};
        for (const [key, val] of Object.entries(value)) {
            sanitized[key] = sanitizeValue(val, depth + 1);
        }
        return sanitized;
    }
    return value;
}
// Middleware to sanitize request body
const sanitizeBody = (req, res, next) => {
    if (req.body) {
        req.body = sanitizeValue(req.body);
    }
    next();
};
exports.sanitizeBody = sanitizeBody;
// Middleware to sanitize request query
const sanitizeQuery = (req, res, next) => {
    if (req.query) {
        req.query = sanitizeValue(req.query);
    }
    next();
};
exports.sanitizeQuery = sanitizeQuery;
