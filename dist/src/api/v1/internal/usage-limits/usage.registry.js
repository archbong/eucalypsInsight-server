"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PlanUsageLimits = void 0;
exports.PlanUsageLimits = {
    starter: {
        products: 100,
        customers: 500,
        warehouses: 1,
        sales: 1000,
        api_calls: 10000,
        storage_mb: 500
    },
    growth: {
        products: 1000,
        customers: 5000,
        warehouses: 3,
        sales: 10000,
        api_calls: 100000,
        storage_mb: 5000
    },
    enterprise: {
        products: null, // unlimited
        customers: null,
        warehouses: null,
        sales: null,
        api_calls: null,
        storage_mb: null
    }
};
