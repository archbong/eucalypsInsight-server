"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.zodFieldError = void 0;
const zod_1 = __importDefault(require("zod"));
const zodFieldError = (result) => {
    const fieldErrors = {};
    if (result.error instanceof zod_1.default.ZodError) {
        const flattened = zod_1.default.flattenError(result.error);
        const fieldErrorsMap = flattened.fieldErrors;
        for (const [key, messages] of Object.entries(fieldErrorsMap)) {
            if (messages && messages.length > 0) {
                fieldErrors[key] = messages;
            }
        }
        // Add global form errors if any
        if (flattened.formErrors.length > 0) {
            fieldErrors["_errors"] = flattened.formErrors;
        }
    }
    return fieldErrors;
};
exports.zodFieldError = zodFieldError;
