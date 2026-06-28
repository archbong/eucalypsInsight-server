"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.industryConfigs = void 0;
exports.getIndustryConfig = getIndustryConfig;
exports.getIndustryTerminology = getIndustryTerminology;
exports.industryConfigs = {
    general: {
        id: "general",
        label: "General Business",
        description: "Standard business operations platform",
        enabledModules: [
            "inventory",
            "sales",
            "customers",
            "billing",
            "team",
            "blog",
            "analytics",
        ],
        suggestedRoles: [
            {
                key: "OWNER",
                label: "Owner",
                description: "Full access to all features",
            },
            {
                key: "ADMIN",
                label: "Administrator",
                description: "Manage day-to-day operations",
            },
            {
                key: "MEMBER",
                label: "Staff",
                description: "Standard operations access",
            },
            {
                key: "VIEWER",
                label: "Viewer",
                description: "Read-only access",
            },
        ],
        terminology: {},
        defaultFeatures: ["inventory", "sales", "customers", "billing"],
    },
    retail: {
        id: "retail",
        label: "Retail",
        description: "Retail store operations with POS support",
        enabledModules: [
            "inventory",
            "sales",
            "customers",
            "billing",
            "team",
            "analytics",
            "products",
        ],
        suggestedRoles: [
            {
                key: "OWNER",
                label: "Store Owner",
                description: "Full store management",
            },
            {
                key: "ADMIN",
                label: "Store Manager",
                description: "Daily operations management",
            },
            {
                key: "MEMBER",
                label: "Sales Associate",
                description: "Process sales and assist customers",
            },
            {
                key: "VIEWER",
                label: "Inventory Clerk",
                description: "Stock checking and reporting",
            },
        ],
        terminology: {
            customer: "Customer",
            sale: "Sale",
            product: "Product",
            inventory: "Stock",
            warehouse: "Store Location",
        },
        defaultFeatures: ["inventory", "sales", "customers", "pos"],
    },
    logistics: {
        id: "logistics",
        label: "Transport & Logistics",
        description: "Fleet, delivery, and warehouse management",
        enabledModules: [
            "inventory",
            "deliveries",
            "customers",
            "team",
            "analytics",
            "warehouses",
        ],
        suggestedRoles: [
            {
                key: "OWNER",
                label: "Fleet Owner",
                description: "Full fleet and business management",
            },
            {
                key: "ADMIN",
                label: "Operations Manager",
                description: "Coordinate logistics operations",
            },
            {
                key: "MEMBER",
                label: "Driver / Dispatcher",
                description: "Delivery execution",
            },
            {
                key: "VIEWER",
                label: "Client",
                description: "Track shipments",
            },
        ],
        terminology: {
            customer: "Client",
            sale: "Shipment",
            product: "Cargo Item",
            inventory: "Warehouse Stock",
            warehouse: "Distribution Center",
            delivery: "Delivery",
        },
        defaultFeatures: ["inventory", "deliveries", "warehouses", "tracking"],
    },
    religious: {
        id: "religious",
        label: "Religious Organization",
        description: "Church, mosque, or religious community management",
        enabledModules: [
            "blog",
            "team",
            "billing",
            "customers",
            "analytics",
            "events",
        ],
        suggestedRoles: [
            {
                key: "OWNER",
                label: "Senior Pastor / Imam",
                description: "Spiritual leadership and oversight",
            },
            {
                key: "ADMIN",
                label: "Administrator",
                description: "Church operations management",
            },
            {
                key: "MEMBER",
                label: "Ministry Leader",
                description: "Department or ministry lead",
            },
            {
                key: "VIEWER",
                label: "Congregant",
                description: "Community member",
            },
        ],
        terminology: {
            customer: "Member",
            sale: "Donation / Contribution",
            product: "Resource",
            inventory: "Resources",
        },
        defaultFeatures: ["blog", "team", "billing", "events"],
    },
    healthcare: {
        id: "healthcare",
        label: "Healthcare",
        description: "Medical practice and clinic management",
        enabledModules: [
            "customers",
            "inventory",
            "billing",
            "team",
            "analytics",
            "audit",
        ],
        suggestedRoles: [
            {
                key: "OWNER",
                label: "Medical Director",
                description: "Full practice oversight",
            },
            {
                key: "ADMIN",
                label: "Practice Manager",
                description: "Operations and compliance",
            },
            {
                key: "MEMBER",
                label: "Healthcare Provider",
                description: "Patient care delivery",
            },
            {
                key: "VIEWER",
                label: "Receptionist",
                description: "Check-in and scheduling access",
            },
        ],
        terminology: {
            customer: "Patient",
            sale: "Consultation / Treatment",
            product: "Medical Supply",
            inventory: "Supplies Inventory",
        },
        defaultFeatures: ["customers", "inventory", "billing", "audit"],
    },
    education: {
        id: "education",
        label: "Education",
        description: "School, academy, or training center management",
        enabledModules: [
            "blog",
            "team",
            "billing",
            "customers",
            "analytics",
            "products",
        ],
        suggestedRoles: [
            {
                key: "OWNER",
                label: "School Director",
                description: "Full institution oversight",
            },
            {
                key: "ADMIN",
                label: "Administrator",
                description: "Academic administration",
            },
            {
                key: "MEMBER",
                label: "Instructor",
                description: "Teaching and content management",
            },
            {
                key: "VIEWER",
                label: "Student",
                description: "Course access",
            },
        ],
        terminology: {
            customer: "Student",
            sale: "Enrollment / Tuition",
            product: "Course / Program",
            inventory: "Learning Materials",
        },
        defaultFeatures: ["blog", "team", "billing", "courses"],
    },
    fintech: {
        id: "fintech",
        label: "Financial Technology",
        description: "Payment processing and financial services",
        enabledModules: ["billing", "customers", "analytics", "audit", "team"],
        suggestedRoles: [
            {
                key: "OWNER",
                label: "CEO / Founder",
                description: "Full platform control",
            },
            {
                key: "ADMIN",
                label: "Compliance Officer",
                description: "Regulatory compliance",
            },
            {
                key: "MEMBER",
                label: "Analyst",
                description: "Transaction analysis",
            },
            {
                key: "VIEWER",
                label: "Auditor",
                description: "Read-only financial audit access",
            },
        ],
        terminology: {
            customer: "Account Holder",
            sale: "Transaction",
            product: "Financial Product",
        },
        defaultFeatures: ["billing", "audit", "analytics", "reconciliation"],
    },
    agency: {
        id: "agency",
        label: "Agency / Service Business",
        description: "Marketing agency, consultancy, or professional services",
        enabledModules: [
            "team",
            "billing",
            "customers",
            "blog",
            "analytics",
            "products",
        ],
        suggestedRoles: [
            {
                key: "OWNER",
                label: "Agency Owner",
                description: "Full agency management",
            },
            {
                key: "ADMIN",
                label: "Project Manager",
                description: "Client and project management",
            },
            {
                key: "MEMBER",
                label: "Team Member",
                description: "Service delivery",
            },
            {
                key: "VIEWER",
                label: "Client",
                description: "Project access and reporting",
            },
        ],
        terminology: {
            customer: "Client",
            sale: "Project / Retainer",
            product: "Service Offering",
        },
        defaultFeatures: ["team", "billing", "customers", "blog"],
    },
};
/**
 * Returns the full IndustryConfig for a given industry identifier.
 * Falls back to "general" if the industry is not recognized.
 */
function getIndustryConfig(industry) {
    return (exports.industryConfigs[industry] || exports.industryConfigs.general);
}
/**
 * Returns the industry-specific terminology for a given key.
 * Falls back to the key itself if no override is defined.
 */
function getIndustryTerminology(industry, key) {
    const config = getIndustryConfig(industry);
    return config.terminology[key] || key;
}
