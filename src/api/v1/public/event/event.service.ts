// Public Event Request Service — for storefront event quote submissions
import { prisma } from "@lib/prisma";

export var eventService = {
  create: function (data: any, organizationId: string) {
    return prisma.eventRequest.create({
      data: {
        eventType: data.eventType,
        eventDate: data.eventDate || null,
        guests: data.guests ? parseInt(data.guests) : null,
        budget: data.budget || null,
        preferences: data.preferences || null,
        name: data.name,
        email: data.email,
        phone: data.phone || null,
        notes: data.notes || null,
        organizationId: organizationId,
      },
    });
  },
};
