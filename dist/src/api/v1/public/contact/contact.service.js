"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.contactService = void 0;
const prisma_1 = require("@lib/prisma");
const audit_service_1 = require("@v1/system/audit/audit.service");
const app_error_1 = require("@shared/errors/app.error");
exports.contactService = {
    async createContact(input, organizationId) {
        const contact = await prisma_1.prisma.contact.create({
            data: {
                ...input,
                organizationId,
            }
        });
        await audit_service_1.auditService.log({
            action: "CREATED",
            entity: "Contact",
            entityId: contact.id,
            organizationId,
        });
        return contact;
    },
    async getContacts(organizationId, page = 1, limit = 20) {
        const skip = (page - 1) * limit;
        const [data, total] = await Promise.all([
            prisma_1.prisma.contact.findMany({
                where: { organizationId },
                orderBy: { createdAt: "desc" },
                skip,
                take: limit,
            }),
            prisma_1.prisma.contact.count({ where: { organizationId } }),
        ]);
        return {
            data,
            meta: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit),
            }
        };
    },
    async getContact(contactId, organizationId) {
        const contact = await prisma_1.prisma.contact.findFirst({
            where: { id: contactId, organizationId },
        });
        if (!contact)
            throw new app_error_1.AppError("Contact not found", 404, true);
        return contact;
    },
    async deleteContact(contactId, organizationId) {
        const contact = await prisma_1.prisma.contact.findFirst({
            where: { id: contactId, organizationId },
        });
        if (!contact)
            throw new app_error_1.AppError("Contact not found", 404, true);
        await prisma_1.prisma.contact.delete({
            where: { id: contactId },
        });
        return await audit_service_1.auditService.log({
            action: "DELETED",
            entity: "Contact",
            entityId: contact.id,
            organizationId,
        });
    },
    async getContactStats(organizationId) {
        const now = new Date();
        const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const startOfWeek = new Date(now);
        startOfWeek.setDate(now.getDate() - 7);
        const [total, today, thisWeek] = await Promise.all([
            prisma_1.prisma.contact.count({ where: { organizationId } }),
            prisma_1.prisma.contact.count({ where: { organizationId, createdAt: { gte: startOfToday } } }),
            prisma_1.prisma.contact.count({ where: { organizationId, createdAt: { gte: startOfWeek } } }),
        ]);
        return { total, today, thisWeek };
    }
};
