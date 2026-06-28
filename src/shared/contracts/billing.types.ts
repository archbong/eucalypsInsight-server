export interface PlanDTO {
  id: string;
  name: string;
  description: string;
  monthlyPrice: number;
  yearlyPrice: number;
  currency: string;
  features: string[];
  limits: {
    members: number;
    storage: number;
    projects: number;
    apiCalls: number;
  };
  isActive: boolean;
}

export interface SubscriptionDTO {
  id: string;
  organizationId: string;
  planId: string;
  plan: PlanDTO;
  status: string;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  trialEnd?: string | null;
  createdAt: string;
  updatedAt: string;
}
