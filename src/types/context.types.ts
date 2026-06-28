export interface Organization {
  id: string;
  name: string;
  slug: string;
  industry: string;
  logoUrl: string | null;
  plan: string;
  createdAt: Date;
  updatedAt: Date;
}


export interface OrganizationMember {
  id: string;
  userId: string;
  organizationId: string;
  role: "OWNER" | "ADMIN" | "MEMBER" | "VIEWER";
}