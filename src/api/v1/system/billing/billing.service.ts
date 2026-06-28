import axios from "axios";
import { prisma } from "@lib/prisma";
import { flwConfig } from "@shared/config/flutterwave.config";
import { auditService } from "@v1/system/audit/audit.service";
import { BillingInterval, SubscriptionStatus } from "@prisma/client";
import type {
  InitializePaymentInput,
  CreatePlanInput,
} from "./billing.validator";
import { FlwPaymentResponse, FlwVerifyResponse } from "src/types/express";
import { publishEvent } from "src/events/publishers/base.publisher";
import { PAYMENT_SUCCESS } from "src/events/events/payment-success.event";
import logger from "@lib/logger";
import type { Plan, Prisma } from "@prisma/client";
import type {
  PlanDTO,
  SubscriptionDTO,
} from "src/shared/contracts/billing.types";
import { Plans } from "src/api/v1/internal/plans/plan.registry";

const FLW_BASE_URL = "https://api.flutterwave.com/v3";

// ── Helper: Get plan features based on plan name ────────────────────────────
function getPlanFeatures(planName: string): string[] {
  const config = Plans[planName.toLowerCase()];
  if (!config) return [];
  return Object.entries(config.features)
    .filter(([, enabled]) => enabled === true)
    .map(([feature]) =>
      feature.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    );
}

// ── DTO Serializers ─────────────────────────────────────────────────────────
export function serializePlan(plan: Plan): PlanDTO {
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

export function serializeSubscription(subscription: any): SubscriptionDTO {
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

const flwAxios = axios.create({
  baseURL: FLW_BASE_URL,
  headers: {
    Authorization: `Bearer ${flwConfig.secretKey}`,
    "Content-Type": "application/json",
  },
});

export const billingService = {
  // ── Get All Plans
  async getPlans(): Promise<PlanDTO[]> {
    const plans = await prisma.plan.findMany({
      where: { isActive: true },
      orderBy: { monthlyPriceInCents: "asc" },
    });
    return plans.map(serializePlan);
  },

  // ── Get Single Plan
  async getPlan(planId: string): Promise<PlanDTO> {
    const plan = await prisma.plan.findUnique({ where: { id: planId } });
    if (!plan) throw new Error("Plan not found");
    return serializePlan(plan);
  },

  // ── Create Plan (Admin)
  async createPlan(input: CreatePlanInput) {
    return prisma.plan.create({ data: input });
  },

  // ── Initialize Payment
  async initializePayment(
    input: InitializePaymentInput,
    organizationId: string,
    userId: string,
  ) {
    const [plan, org, user] = await Promise.all([
      prisma.plan.findUnique({ where: { id: input.planId } }),
      prisma.organization.findUnique({ where: { id: organizationId } }),
      prisma.user.findUnique({ where: { id: userId } }),
    ]);

    if (!plan) throw new Error("Plan not found");
    if (!org) throw new Error("Organization not found");
    if (!user) throw new Error("User not found");

    const amount =
      input.billingInterval === BillingInterval.MONTHLY
        ? plan.monthlyPriceInCents / 100 // convert kobo to naira
        : plan.yearlyPriceInCents / 100;

    const txRef = `sub-${organizationId}-${Date.now()}`;

    const payload = {
      tx_ref: txRef,
      amount,
      currency: "NGN",
      redirect_url: `${flwConfig.appUrl}/auth/payment-verification`,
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

    const response = await flwAxios.post<FlwPaymentResponse>(
      "/payments",
      payload,
    );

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
  async verifyPayment(transactionId: string) {
    return prisma.$transaction(async (tx) => {
      // Idempotency check: if this transaction was already processed, return existing subscription
      const existingInvoice = await tx.invoice.findUnique({
        where: { stripeInvoiceId: transactionId },
      });

      if (existingInvoice) {
        const subscription = await tx.subscription.findUnique({
          where: { id: existingInvoice.subscriptionId },
          include: { plan: true, invoices: { orderBy: { createdAt: "desc" } } },
        });
        if (!subscription) throw new Error("Subscription not found");
        return subscription;
      }

      // Verify transaction with Flutterwave
      const response = await flwAxios.get<FlwVerifyResponse>(
        `/transactions/${transactionId}/verify`,
      );
      const txData = response.data.data;

      if (
        response.data.status !== "success" ||
        txData.status !== "successful"
      ) {
        throw new Error("Payment verification failed");
      }

      const { organizationId, planId, billingInterval, userId } = txData.meta;

      // Calculate subscription period
      const now = new Date();
      const currentPeriodEnd = new Date(now);

      if (billingInterval === BillingInterval.MONTHLY) {
        currentPeriodEnd.setMonth(currentPeriodEnd.getMonth() + 1);
      } else {
        currentPeriodEnd.setFullYear(currentPeriodEnd.getFullYear() + 1);
      }

      // Look up the plan to get its name for updating org.plan
      const plan = await tx.plan.findUnique({ where: { id: planId } });
      if (!plan) throw new Error("Plan not found");

      // Upsert subscription within the transaction
      const subscription = await tx.subscription.upsert({
        where: { organizationId },
        update: {
          planId,
          status: SubscriptionStatus.ACTIVE,
          billingInterval,
          currentPeriodStart: now,
          currentPeriodEnd,
          cancelAtPeriodEnd: false,
        },
        create: {
          organizationId,
          planId,
          status: SubscriptionStatus.ACTIVE,
          billingInterval,
          currentPeriodStart: now,
          currentPeriodEnd,
        },
      });

      // Update organization plan so feature gates & usage limits reflect the new plan
      await tx.organization.update({
        where: { id: organizationId },
        data: { plan: plan.name.toLowerCase() },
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
      await publishEvent({
        type: PAYMENT_SUCCESS,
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
  async getSubscription(organizationId: string): Promise<SubscriptionDTO> {
    const subscription = await prisma.subscription.findUnique({
      where: { organizationId },
      include: { plan: true, invoices: { orderBy: { createdAt: "desc" } } },
    });

    if (!subscription) throw new Error("No subscription found");
    return serializeSubscription(subscription);
  },

  // ── Cancel Subscription
  async cancelSubscription(organizationId: string, userId: string) {
    const subscription = await prisma.subscription.findUnique({
      where: { organizationId },
    });

    if (!subscription) throw new Error("No active subscription found");

    const updated = await prisma.subscription.update({
      where: { organizationId },
      data: { cancelAtPeriodEnd: true },
    });

    await auditService.log({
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
  async handleWebhook(payload: any, signature: string, rawBody: string) {
    // Verify webhook signature using raw body for deterministic hash
    const crypto = await import("crypto");
    const expectedSignature = crypto
      .createHmac("sha256", flwConfig.webhookSecret)
      .update(rawBody)
      .digest("hex");

    // Use timing-safe comparison to prevent timing attacks
    if (
      expectedSignature.length !== signature.length ||
      !crypto.timingSafeEqual(
        Buffer.from(expectedSignature),
        Buffer.from(signature),
      )
    ) {
      throw new Error("Invalid webhook signature");
    }

    const { event, data } = payload;

    switch (event) {
      case "charge.completed":
        if (data.status === "successful") {
          await billingService.verifyPayment(data.id.toString());
        }
        break;

      case "subscription.cancelled":
        // SAFETY CHECK: Ensure meta.organizationId exists
        if (!data.meta?.organizationId) {
          throw new Error(
            "subscription.cancelled webhook missing organizationId in meta",
          );
        }
        await prisma.subscription.updateMany({
          where: { organization: { id: data.meta.organizationId } },
          data: { status: SubscriptionStatus.CANCELED },
        });
        break;

      default:
        logger.warn({ event }, "Unhandled webhook event");
    }
  },
};
