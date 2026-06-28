import { IndustryConfig } from "./industry.config";

export const Industries: Record<string, IndustryConfig> = {
  general: {
    key: "general",
    label: "General Business",
    enabledFeatures: [
      "products",
      "sales",
      "inventory",
      "customers",
      "warehouses",
      "blog",
      "analytics",
      "notifications",
    ],
  },

  food: {
    key: "food",
    label: "Food & Restaurant",
    enabledFeatures: [
      "products",
      "sales",
      "inventory",
      "customers",
      "warehouses",
      "blog",
      "recipes",
      "analytics",
    ],
  },

  drinks: {
    key: "drinks",
    label: "Beverage Wholesale",
    enabledFeatures: [
      "products",
      "sales",
      "inventory",
      "customers",
      "warehouses",
      "blog",
      "analytics",
    ],
  },

  hair: {
    key: "hair",
    label: "Hair & Beauty Wholesale",
    enabledFeatures: [
      "products",
      "sales",
      "inventory",
      "customers",
      "warehouses",
      "blog",
      "analytics",
    ],
  },

  ngo: {
    key: "ngo",
    label: "NGO / Non-Profit",
    enabledFeatures: ["blog", "analytics", "newsletter", "notifications"],
  },
};
