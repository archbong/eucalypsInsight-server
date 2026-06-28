"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.billingService = void 0;
exports.serializePlan = serializePlan;
exports.serializeSubscription = serializeSubscription;
const axios_1 = __importDefault(require("axios"));
const prisma_1 = require("@lib/prisma");
const flutterwave_config_1 = require("@shared/config/flutterwave.config");
const audit_service_1 = require("@v1/system/audit/audit.service");
const client_1 = require("@prisma/client");
const base_publisher_1 = require("src/events/publishers/base.publisher");
const payment_success_event_1 = require("src/events/events/payment-success.event");
const logger_1 = __importDefault(require("@lib/logger"));
const plan_registry_1 = require("src/api/v1/internal/plans/plan.registry");
const FLW_BASE_URL = "https://api.flutterwave.com/v3";
// ── Helper: Get plan features based on plan name ────────────────────────────
function getPlanFeatures(planName) {
    const config = plan_registry_1.Plans[planName.toLowerCase()];
    if (!config)
        return [];
    return Object.entries(config.features)
        .filter(([, enabled]) => enabled === true)
        .map(([feature]) => feature.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()));
}
// ── DTO Serializers ─────────────────────────────────────────────────────────
function serializePlan(plan) {
    return {
        id: plan.id,
        name: plan.name,
        description: plan.description || "",
        monthlyPrice: plan.monthlyPriceInCents / 100,
        yearlyPrice: plan.yearlyPriceInCents / 100,
        currency: "USD",
        features: getPlanFeatures(plan.name),
        limits: {
            members: plan.maxMembers,
            storage: 1000,
            projects: plan.maxProjects,
            apiCalls: 10000,
        },
        isActive: plan.isActive,
    };
}
function serializeSubscription(subscription) {
    const plan = serializePlan(subscription.plan);
    return {
        id: subscription.id,
        organizationId: subscription.organizationId,
        planId: subscription.planId,
        plan,
        status: subscription.status,
        currentPeriodStart: subscription.currentPeriodStart?.toISOString() ?? null,
        currentPeriodEnd: subscription.currentPeriodEnd?.toISOString() ?? null,
        cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
        trialEnd: subscription.trialEndsAt?.toISOString() ?? null,
        createdAt: subscription.createdAt.toISOString(),
        updatedAt: subscription.updatedAt.toISOString(),
    };
}
const flwAxios = axios_1.default.create({
    baseURL: FLW_BASE_URL,
    headers: {
        Authorization: `Bearer ${flutterwave_config_1.flwConfig.secretKey}`,
        "Content-Type": "application/json",
    },
});
exports.billingService = {
    // ── Get All Plans
    async getPlans() {
        const plans = await prisma_1.prisma.plan.findMany({
            where: { isActive: true },
            orderBy: { monthlyPriceInCents: "asc" },
        });
        return plans.map(serializePlan);
    },
    // ── Get Single Plan
    async getPlan(planId) {
        const plan = await prisma_1.prisma.plan.findUnique({ where: { id: planId } });
        if (!plan)
            throw new Error("Plan not found");
        return serializePlan(plan);
    },
    // ── Create Plan (Admin)
    async createPlan(input) {
        return prisma_1.prisma.plan.create({ data: input });
    },
    // ── Initialize Payment
    async initializePayment(input, organizationId, userId) {
        const [plan, org, user] = await Promise.all([
            prisma_1.prisma.plan.findUnique({ where: { id: input.planId } }),
            prisma_1.prisma.organization.findUnique({ where: { id: organizationId } }),
            prisma_1.prisma.user.findUnique({ where: { id: userId } }),
        ]);
        if (!plan)
            throw new Error("Plan not found");
        if (!org)
            throw new Error("Organization not found");
        if (!user)
            throw new Error("User not found");
        const amount = input.billingInterval === client_1.BillingInterval.MONTHLY
            ? plan.monthlyPriceInCents / 100 // convert kobo to naira
            : plan.yearlyPriceInCents / 100;
        const txRef = `sub-${organizationId}-${Date.now()}`;
        const payload = {
            tx_ref: txRef,
            amount,
            currency: "NGN",
            redirect_url: `${flutterwave_config_1.flwConfig.appUrl}/auth/payment-verification`,
            customer: {
                email: user.email,
                name: `${user.firstName} ${user.lastName}`,
            },
            meta: {
                organizationId,
                planId: input.planId,
                billingInterval: input.billingInterval,
                userId,
            },
            customizations: {
                title: org.name,
                description: `${plan.name} - ${input.billingInterval} subscription`,
            },
        };
        const response = await flwAxios.post("/payments", payload);
        if (response.data.status !== "success") {
            throw new Error("Failed to initialize payment");
        }
        // NOTE: PAYMENT_SUCCESS event is NOT published here.
        // It will be published after payment is verified via webhook
        // or the verify redirect endpoint.
        return {
            paymentLink: response.data.data.link,
            txRef,
        };
    },
    // ── Verify Payment (idempotent, within a DB transaction)
    async verifyPayment(transactionId) {
        return prisma_1.prisma.$transaction(async (tx) => {
            // Idempotency check: if this transaction was already processed, return existing subscription
            const existingInvoice = await tx.invoice.findUnique({
                where: { stripeInvoiceId: transactionId },
            });
            if (existingInvoice) {
                const subscription = await tx.subscription.findUnique({
                    where: { id: existingInvoice.subscriptionId },
                    include: { plan: true, invoices: { orderBy: { createdAt: "desc" } } },
                });
                if (!subscription)
                    throw new Error("Subscription not found");
                return subscription;
            }
            // Verify transaction with Flutterwave
            const response = await flwAxios.get(`/transactions/${transactionId}/verify`);
            const txData = response.data.data;
            if (response.data.status !== "success" ||
                txData.status !== "successful") {
                throw new Error("Payment verification failed");
            }
            const { organizationId, planId, billingInterval, userId } = txData.meta;
            // Calculate subscription period
            const now = new Date();
            const currentPeriodEnd = new Date(now);
            if (billingInterval === client_1.BillingInterval.MONTHLY) {
                currentPeriodEnd.setMonth(currentPeriodEnd.getMonth() + 1);
            }
            else {
                currentPeriodEnd.setFullYear(currentPeriodEnd.getFullYear() + 1);
            }
            // Upsert subscription within the transaction
            const subscription = await tx.subscription.upsert({
                where: { organizationId },
                update: {
                    planId,
                    status: client_1.SubscriptionStatus.ACTIVE,
                    billingInterval,
                    currentPeriodStart: now,
                    currentPeriodEnd,
                    cancelAtPeriodEnd: false,
                },
                create: {
                    organizationId,
                    planId,
                    status: client_1.SubscriptionStatus.ACTIVE,
                    billingInterval,
                    currentPeriodStart: now,
                    currentPeriodEnd,
                },
            });
            // Record invoice within the transaction
            await tx.invoice.create({
                data: {
                    subscriptionId: subscription.id,
                    stripeInvoiceId: transactionId,
                    amountInCents: Math.round(txData.amount * 100),
                    currency: txData.currency.toLowerCase(),
                    paid: true,
                    periodStart: now,
                    periodEnd: currentPeriodEnd,
                },
            });
            // Audit log within the transaction
            await tx.auditLog.create({
                data: {
                    action: "SUBSCRIPTION_CHANGED",
                    entity: "Subscription",
                    entityId: subscription.id,
                    organizationId,
                    userId,
                    metadata: {
                        planId,
                        billingInterval,
                        amount: txData.amount,
                        transactionId: txData.id,
                    },
                },
            });
            // Publish success event after successful verification
            await (0, base_publisher_1.publishEvent)({
                type: payment_success_event_1.PAYMENT_SUCCESS,
                organizationId,
                data: {
                    userId,
                    amount: txData.amount,
                    currency: txData.currency.toLowerCase(),
                },
            });
            return subscription;
        });
    },
    // ── Get Subscription
    async getSubscription(organizationId) {
        const subscription = await prisma_1.prisma.subscription.findUnique({
            where: { organizationId },
            include: { plan: true, invoices: { orderBy: { createdAt: "desc" } } },
        });
        if (!subscription)
            throw new Error("No subscription found");
        return serializeSubscription(subscription);
    },
    // ── Cancel Subscription
    async cancelSubscription(organizationId, userId) {
        const subscription = await prisma_1.prisma.subscription.findUnique({
            where: { organizationId },
        });
        if (!subscription)
            throw new Error("No active subscription found");
        const updated = await prisma_1.prisma.subscription.update({
            where: { organizationId },
            data: { cancelAtPeriodEnd: true },
        });
        await audit_service_1.auditService.log({
            action: "SUBSCRIPTION_CHANGED",
            entity: "Subscription",
            entityId: subscription.id,
            organizationId,
            userId,
            metadata: { action: "cancel_at_period_end" },
        });
        return updated;
    },
    // ── Webhook Handler
    async handleWebhook(payload, signature, rawBody) {
        // Verify webhook signature using raw body for deterministic hash
        const crypto = await Promise.resolve().then(() => __importStar(require("crypto")));
        const expectedSignature = crypto
            .createHmac("sha256", flutterwave_config_1.flwConfig.webhookSecret)
            .update(rawBody)
            .digest("hex");
        // Use timing-safe comparison to prevent timing attacks
        if (expectedSignature.length !== signature.length ||
            !crypto.timingSafeEqual(Buffer.from(expectedSignature), Buffer.from(signature))) {
            throw new Error("Invalid webhook signature");
        }
        const { event, data } = payload;
        switch (event) {
            case "charge.completed":
                if (data.status === "successful") {
                    await exports.billingService.verifyPayment(data.id.toString());
                }
                break;
            case "subscription.cancelled":
                // SAFETY CHECK: Ensure meta.organizationId exists
                if (!data.meta?.organizationId) {
                    throw new Error("subscription.cancelled webhook missing organizationId in meta");
                }
                await prisma_1.prisma.subscription.updateMany({
                    where: { organization: { id: data.meta.organizationId } },
                    data: { status: client_1.SubscriptionStatus.CANCELED },
                });
                break;
            default:
                logger_1.default.warn({ event }, "Unhandled webhook event");
        }
    },
};
