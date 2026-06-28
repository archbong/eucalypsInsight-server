import { Feature } from "../feature-gates/features.types";
import { Industry } from "./industry.types";

export interface IndustryConfig {
  key: Industry;
  label: string;
  enabledFeatures: Feature[];
}