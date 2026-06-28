import { PlanConfig } from "./plan.config";

export const Plans: Record<string, PlanConfig> = {
  free: {
    key: "free",
    priceMonthly: 0,
    priceYearly: 0,

    features: {
      products: true,
      sales: true,
      inventory: true,
      customers: true,
      warehouses: false,
      blog: false,
      recipes: false,
      analytics: false,
      newsletter: false,
    },

    limits: {
      products: 20,
      customers: 100,
      warehouses: 0,
      sales: 500,
      api_calls: 1000,
      storage_mb: 100,
    },
  },

  starter: {
    key: "starter",
    priceMonthly: 5000,
    priceYearly: 50000,

    features: {
      products: true,
      sales: true,
      inventory: true,
      customers: true,
      warehouses: false,
      blog: false,
      recipes: false,
      analytics: false,
      newsletter: false,
    },

    limits: {
      products: 100,
      customers: 500,
      warehouses: 1,
      sales: 1000,
      api_calls: 10000,
      storage_mb: 500,
    },
  },

  growth: {
    key: "growth",
    priceMonthly: 15000,
    priceYearly: 150000,

    features: {
      products: true,
      sales: true,
      inventory: true,
      customers: true,
      warehouses: true,
      blog: true,
      recipes: true,
      analytics: true,
      newsletter: false,
    },

    limits: {
      products: 1000,
      customers: 5000,
      warehouses: 3,
      sales: 10000,
      api_calls: 100000,
      storage_mb: 5000,
    },
  },

  enterprise: {
    key: "enterprise",
    priceMonthly: 50000,
    priceYearly: 500000,

    features: {
      products: true,
      sales: true,
      inventory: true,
      customers: true,
      warehouses: true,
      blog: true,
      recipes: true,
      analytics: true,
      newsletter: true,
    },

    limits: {
      products: null,
      customers: null,
      warehouses: null,
      sales: null,
      api_calls: null,
      storage_mb: null,
    },
  },
};
