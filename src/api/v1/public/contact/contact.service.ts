import { prisma } from "@lib/prisma";
import { ContactFormValues } from "./contact.validator";
import { auditService } from "@v1/system/audit/audit.service";
import { AppError } from "@shared/errors/app.error";


export const contactService = {

  async createContact(input: ContactFormValues, organizationId: string) {
    const contact = await prisma.contact.create({
      data: {
        ...input,
        organizationId,
      }
    });

    await auditService.log({
      action: "CREATED",
      entity: "Contact",
      entityId: contact.id,
      organizationId,
    })

    return contact;
  },
  async getContacts(organizationId: string, page: number = 1, limit: number = 20) {
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      prisma.contact.findMany({
        where: { organizationId },
        orderBy: { createdAt: "desc" },
        skip,
        take: limit,
      }),
      prisma.contact.count({ where: { organizationId } }),
    ])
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
  async getContact(contactId: string, organizationId: string) {
    const contact = await prisma.contact.findFirst({
      where: { id: contactId, organizationId },
    });
    if (!contact) throw new AppError("Contact not found", 404, true);
    return contact;
  },
  async deleteContact(contactId: string, organizationId: string) {
    const contact = await prisma.contact.findFirst({
      where: { id: contactId, organizationId },
    });
    if (!contact) throw new AppError("Contact not found", 404, true);

    await prisma.contact.delete({
      where: { id: contactId },
    })

    return await auditService.log({
      action: "DELETED",
      entity: "Contact",
      entityId: contact.id,
      organizationId,
    });

  },
  async getContactStats(organizationId: string) {
    const now = new Date();

    const startOfToday = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate()
    );
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - 7);

    const [total, today, thisWeek] = await Promise.all([
      prisma.contact.count({ where: { organizationId } }),
      prisma.contact.count({ where: { organizationId, createdAt: { gte: startOfToday } } }),
      prisma.contact.count({ where: { organizationId, createdAt: { gte: startOfWeek } } }),
    ])
    return { total, today, thisWeek };
  }
};