import { Feature } from "../feature-gates/features.types";

import { UsageMetric } from "../usage-limits/usage.types";
import { Plan } from "./plan.types";

export interface PlanConfig {
  key: Plan;
  priceMonthly: number;
  priceYearly: number;

  features: Partial<Record<Feature, boolean>>;
  limits: Partial<Record<UsageMetric, number | null>>;
}