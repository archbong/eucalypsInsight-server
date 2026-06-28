import { BillingInterval } from "@prisma/client";
// types/express.d.ts
import { User, Organization, OrganizationMember } from "@prisma/client";

// ── Flutterwave Response Types ───────────────────────────────────────────────
export interface FlwPaymentResponse {
  status: string;
  data: { link: string };
}

export interface FlwVerifyResponse {
  status: string;
  data: {
    id: number;
    status: string;
    amount: number;
    currency: string;
    meta: {
      organizationId: string;
      planId: string;
      billingInterval: BillingInterval;
      userId: string;
    };
  };
}

export interface LogAuditParams {
  action: AuditAction;
  entity: string;
  entityId?: string;
  metadata?: Record<string, any>;
  ipAddress?: string;
  organizationId: string;
  userId?: string;
}

declare global {
  namespace Express {
    interface Request {
      auth?: {
        userId: string;
        email: string;
      };
      org?: Organization;
      member?: OrganizationMember;
      isApiKey?: boolean;
      isOverage?: boolean;
      apiKeyId?: string;
      planLimit?: number | null; // null means unlimited (enterprise)
      currentUsage?: number;
      plan?: string;
      apiKey?: {
        id: string;
        organizationId: string;
        plan: string;
        subscription: any;
      };
      requestId?: string;
      rawBody?: string;
    }
  }
}

export {};
