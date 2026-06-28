"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.auditController = void 0;
const audit_service_1 = require("./audit.service");
const audit_validator_1 = require("./audit.validator");
const response_1 = require("@shared/http/response");
const zodFieldError_util_1 = require("@shared/utils/zodFieldError.util");
exports.auditController = {
    async getOrgLogs(req, res, next) {
        const result = audit_validator_1.getLogsSchema.safeParse(req.query);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Invalid query parameters", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const data = await audit_service_1.auditService.getOrgLogs(req.org.id, result.data);
            return response_1.HttpResponse.success(res, data);
        }
        catch (err) {
            next(err);
        }
    },
    async getLog(req, res, next) {
        try {
            const log = await audit_service_1.auditService.getLog(req.params.id, req.org.id);
            return response_1.HttpResponse.success(res, log);
        }
        catch (err) {
            next(err);
        }
    },
};
