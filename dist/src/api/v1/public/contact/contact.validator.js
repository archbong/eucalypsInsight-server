"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.contactQuerySchema = exports.contactSchema = void 0;
const zod_1 = __importDefault(require("zod"));
exports.contactSchema = zod_1.default.object({
    name: zod_1.default
        .string()
        .min(2, "Name must be at least 2 characters")
        .openapi({ example: "Samuel Archibong" }),
    email: zod_1.default.email("Invalid email address")
        .openapi({ example: "samuelarchitude@email.com" }),
    subject: zod_1.default.string().min(1, "Please select a subject")
        .openapi({ example: "API Service" }),
    message: zod_1.default.string().min(10, "Message must be at least 10 characters")
        .openapi({ example: "Hi I would like to make an inquire about your api services..." }),
});
exports.contactQuerySchema = zod_1.default.object({
    page: zod_1.default.coerce.number().int().positive().default(1),
    limit: zod_1.default.coerce.number().int().min(1).max(100).default(50),
});
