import { Feature } from "./features.types";
import { Industries } from "../industries/industry.registry";
import { Plans } from "../plans/plan.registry";

type OrgContext = {
  industry: string;
  plan: string;
};

export class FeatureEngine {
  static check(feature: Feature, org: OrgContext) {
    const industry = Industries[org.industry];
    const plan = Plans[org.plan as keyof typeof Plans];

    // 1. Industry restriction
    if (!industry) {
      return {
        allowed: false,
        reason: `Industry '${org.industry}' is not recognised`,
      };
    }

    if (!industry.enabledFeatures.includes(feature)) {
      return {
        allowed: false,
        reason: `Feature '${feature}' is not allowed for industry '${org.industry}'`,
      };
    }

    // 2. Plan restriction
    if (!plan) {
      return {
        allowed: false,
        reason: `Plan '${org.plan}' is not recognised`,
      };
    }

    if (!plan.features[feature]) {
      return {
        allowed: false,
        reason: `Feature '${feature}' is not available on '${org.plan}' plan`,
      };
    }

    return { allowed: true };
  }
}
