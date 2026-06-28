"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Plans = void 0;
exports.Plans = {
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
            newsletter: false
        },
        limits: {
            products: 100,
            customers: 500,
            warehouses: 1,
            sales: 1000,
            api_calls: 10000,
            storage_mb: 500
        }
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
            newsletter: false
        },
        limits: {
            products: 1000,
            customers: 5000,
            warehouses: 3,
            sales: 10000,
            api_calls: 100000,
            storage_mb: 5000
        }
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
            newsletter: true
        },
        limits: {
            products: null,
            customers: null,
            warehouses: null,
            sales: null,
            api_calls: null,
            storage_mb: null
        }
    }
};
