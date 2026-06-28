import { IndustryConfig } from "@v1/internal/industries/industry.config";

export const industryConfigs: Record<
  string,
  IndustryConfig & {
    id: string;
    label: string;
    description: string;
    enabledModules: string[];
    suggestedRoles: Array<{ key: string; label: string }>;
    terminology: Record<string, string>;
  }
> = {
  general: {
    id: "general",
    label: "General Business",
    description:
      "Standard business operations with inventory, sales, customers, and analytics.",
    key: "general",
    enabledFeatures: [
      "products",
      "sales",
      "inventory",
      "customers",
      "warehouses",
      "blog",
      "analytics",
      "newsletter",
      "notifications",
    ],
    enabledModules: [
      "products",
      "sales",
      "inventory",
      "customers",
      "warehouses",
      "blog",
      "analytics",
      "newsletter",
    ],
    suggestedRoles: [
      { key: "OWNER", label: "Business Owner" },
      { key: "ADMIN", label: "Manager" },
      { key: "MEMBER", label: "Staff" },
    ],
    terminology: {
      products: "Products",
      sales: "Sales",
      customers: "Customers",
      inventory: "Inventory",
      warehouse: "Warehouse",
    },
  },

  food: {
    id: "food",
    label: "Food & Restaurant",
    description:
      "Restaurants, food vendors, and catering businesses with recipe management.",
    key: "food",
    enabledFeatures: [
      "products",
      "sales",
      "inventory",
      "customers",
      "warehouses",
      "blog",
      "recipes",
      "analytics",
      "newsletter",
      "notifications",
    ],
    enabledModules: [
      "products",
      "sales",
      "inventory",
      "customers",
      "warehouses",
      "blog",
      "recipes",
      "analytics",
    ],
    suggestedRoles: [
      { key: "OWNER", label: "Restaurant Owner" },
      { key: "ADMIN", label: "Head Chef / Manager" },
      { key: "MEMBER", label: "Kitchen Staff" },
    ],
    terminology: {
      products: "Menu Items",
      sales: "Orders",
      customers: "Diners",
      inventory: "Pantry Stock",
      warehouse: "Storage",
    },
  },

  drinks: {
    id: "drinks",
    label: "Beverage Wholesale",
    description:
      "Beverage distributors, wholesale drinks suppliers, and bar inventory management.",
    key: "drinks",
    enabledFeatures: [
      "products",
      "sales",
      "inventory",
      "customers",
      "warehouses",
      "blog",
      "analytics",
      "newsletter",
      "notifications",
    ],
    enabledModules: [
      "products",
      "sales",
      "inventory",
      "customers",
      "warehouses",
      "blog",
      "analytics",
    ],
    suggestedRoles: [
      { key: "OWNER", label: "Distributor Owner" },
      { key: "ADMIN", label: "Operations Manager" },
      { key: "MEMBER", label: "Sales Rep" },
    ],
    terminology: {
      products: "Beverages",
      sales: "Wholesale Orders",
      customers: "Retailers",
      inventory: "Stock",
      warehouse: "Depot",
    },
  },

  hair: {
    id: "hair",
    label: "Hair & Beauty Wholesale",
    description:
      "Hair attachment retailers, beauty supply stores, and salon wholesale suppliers.",
    key: "hair",
    enabledFeatures: [
      "products",
      "sales",
      "inventory",
      "customers",
      "warehouses",
      "blog",
      "analytics",
      "newsletter",
      "notifications",
    ],
    enabledModules: [
      "products",
      "sales",
      "inventory",
      "customers",
      "warehouses",
      "blog",
      "analytics",
      "newsletter",
    ],
    suggestedRoles: [
      { key: "OWNER", label: "Salon Owner" },
      { key: "ADMIN", label: "Store Manager" },
      { key: "MEMBER", label: "Stylist" },
    ],
    terminology: {
      products: "Hair Products",
      sales: "Sales",
      customers: "Clients",
      inventory: "Stock",
      warehouse: "Store Room",
    },
  },

  ngo: {
    id: "ngo",
    label: "NGO / Non-Profit",
    description:
      "Non-profit organizations, charities, and foundations managing programs, donors, and impact.",
    key: "ngo",
    enabledFeatures: ["blog", "analytics", "newsletter", "notifications"],
    enabledModules: ["blog", "analytics", "newsletter"],
    suggestedRoles: [
      { key: "OWNER", label: "Executive Director" },
      { key: "ADMIN", label: "Program Manager" },
      { key: "MEMBER", label: "Volunteer / Staff" },
    ],
    terminology: {
      products: "Programs",
      sales: "Donations",
      customers: "Donors & Beneficiaries",
      inventory: "Resources",
      warehouse: "Distribution Center",
    },
  },
};

export const getIndustryConfig = (industry: string) => {
  const config = industryConfigs[industry];
  if (!config) {
    return industryConfigs.general;
  }
  return config;
};
