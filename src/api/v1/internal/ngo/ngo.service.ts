import { prisma } from "@lib/prisma";

export type NgoContentType =
  | "programs"
  | "events"
  | "stories"
  | "leadership"
  | "mission"
  | "partners"
  | "gallery"
  | "financials";

export const ngoService = {
  /** List content by type for an organization */
  async list(organizationId: string, type: NgoContentType) {
    return prisma.ngoContent.findMany({
      where: { organizationId, type, isPublished: true },
      orderBy: [{ sortOrder: "asc" }, { createdAt: "desc" }],
      select: {
        id: true,
        type: true,
        slug: true,
        title: true,
        data: true,
        isFeatured: true,
        sortOrder: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  },

  /** Get a single content item */
  async get(organizationId: string, type: NgoContentType, slug: string) {
    return prisma.ngoContent.findUnique({
      where: { organizationId_type_slug: { organizationId, type, slug } },
      select: {
        id: true,
        type: true,
        slug: true,
        title: true,
        data: true,
        isFeatured: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  },

  /** Create or update content */
  async upsert(
    organizationId: string,
    type: NgoContentType,
    slug: string,
    title: string,
    data: any,
    isFeatured?: boolean,
    sortOrder?: number,
  ) {
    return prisma.ngoContent.upsert({
      where: { organizationId_type_slug: { organizationId, type, slug } },
      update: { title, data, isFeatured, sortOrder },
      create: { organizationId, type, slug, title, data, isFeatured, sortOrder },
    });
  },

  /** Delete content */
  async delete(organizationId: string, type: NgoContentType, slug: string) {
    return prisma.ngoContent.delete({
      where: { organizationId_type_slug: { organizationId, type, slug } },
    });
  },
};
