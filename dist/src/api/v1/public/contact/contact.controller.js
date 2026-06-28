"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.contactController = void 0;
const contact_validator_1 = require("./contact.validator");
const contact_service_1 = require("./contact.service");
const response_1 = require("@shared/http/response");
const zodFieldError_util_1 = require("@shared/utils/zodFieldError.util");
exports.contactController = {
    async createContact(req, res, next) {
        const result = contact_validator_1.contactSchema.safeParse(req.body);
        if (!result.success) {
            return response_1.HttpResponse.badRequest(res, "Invalid request body", (0, zodFieldError_util_1.zodFieldError)(result));
        }
        try {
            const contact = await contact_service_1.contactService.createContact(result.data, req.org.id);
            return response_1.HttpResponse.created(res, contact);
        }
        catch (err) {
            next(err);
        }
    },
    async getContacts(req, res, next) {
        try {
            const contacts = await contact_service_1.contactService.getContacts(req.org.id);
            return response_1.HttpResponse.success(res, { data: contacts });
        }
        catch (err) {
            next(err);
        }
    },
    async getContact(req, res, next) {
        try {
            const contact = await contact_service_1.contactService.getContact(req.params.contactId, req.org.id);
            return response_1.HttpResponse.success(res, contact);
        }
        catch (err) {
            next(err);
        }
    },
    async deleteContact(req, res, next) {
        try {
            await contact_service_1.contactService.deleteContact(req.params.contactId, req.org.id);
            return response_1.HttpResponse.success(res, {
                message: "Contact deleted successfully",
            });
        }
        catch (err) {
            next(err);
        }
    },
    async getContactStats(req, res, next) {
        try {
            const stats = await contact_service_1.contactService.getContactStats(req.org.id);
            return response_1.HttpResponse.success(res, stats);
        }
        catch (err) {
            next(err);
        }
    },
};
