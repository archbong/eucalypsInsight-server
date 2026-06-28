// src/api/v1/system/payments/payment.service.ts
import { prisma } from "@lib/prisma";
import { flwConfig } from "@shared/config/flutterwave.config";
import { auditService } from "@v1/system/audit/audit.service";
import { PaymentStatus, PaymentMethod, SaleStatus } from "@prisma/client";
import logger from "@lib/logger";
import crypto from "crypto";

// Platform fee percentage (configurable per plan)
const DEFAULT_PLATFORM_FEE_PERCENT = 1.5; // 1.5%

// ── Get org payment config or platform fallback ─────────────────────────────
async function getOrgPaymentConfig(organizationId: string) {
  const config = await prisma.organizationPaymentConfig.findUnique({
    where: { organizationId },
  });
  if (config?.isActive && config?.secretKey) {
    return config;
  }
  return null;
}

// ── HMAC Verification ──────────────────────────────────────────────────────
function verifyHmac(
  secret: string,
  signature: string,
  rawBody: string,
  algorithm: "sha256" | "sha512" = "sha256",
): boolean {
  const expected = crypto
    .createHmac(algorithm, secret)
    .update(rawBody)
    .digest("hex");

  if (expected.length !== signature.length) return false;
  try {
    return crypto.timingSafeEqual(
      Buffer.from(expected),
      Buffer.from(signature),
    );
  } catch {
    return false;
  }
}

// ── Parse Providers ─────────────────────────────────────────────────────────
function parseFlutterwavePayload(payload: any) {
  const { event, data } = payload;
  return {
    event,
    reference: data?.tx_ref || data?.reference || "",
    providerRef: String(data?.id || ""),
    status: data?.status === "successful" ? "successful" : "failed",
    amount: parseFloat(data?.amount || "0"),
    currency: (data?.currency || "NGN").toUpperCase(),
    customerEmail: data?.customer?.email || "",
    customerName: data?.customer?.name || "",
    paymentMethod: data?.payment_type || data?.payment_method || "",
    rawPayload: payload,
  };
}

function parseMoniepointPayload(payload: any) {
  const { eventType, data } = payload;
  return {
    event: eventType || "terminal.payment",
    reference: data?.reference || data?.transactionReference || "",
    providerRef: data?.transactionId || data?.rrn || "",
    status: data?.status === "APPROVED" ? "successful" : "failed",
    amount: parseFloat(data?.amount || "0"),
    currency: "NGN",
    customerEmail: data?.customer?.email || "",
    customerName: data?.customer?.name || "",
    paymentMethod: "TERMINAL",
    rawPayload: payload,
  };
}

// ── Platform Fee ────────────────────────────────────────────────────────────
async function recordPlatformFee(
  organizationId: string,
  saleId: string,
  transactionId: string,
  saleAmount: number,
) {
  const feePct = DEFAULT_PLATFORM_FEE_PERCENT;
  const feeAmount = (saleAmount * feePct) / 100;

  await prisma.platformFee.create({
    data: {
      organizationId,
      saleId,
      transactionId,
      amount: feeAmount,
      percentage: feePct,
      description: `Platform fee (${feePct}%) on sale payment`,
    },
  });

  logger.info(
    { organizationId, saleId, feeAmount, feePct },
    "Platform fee recorded",
  );
}

// ── Reconcile Sale ──────────────────────────────────────────────────────────
async function reconcileSale(
  reference: string,
  amount: number,
  providerRef: string,
  provider: string,
  paymentMethod: string,
  organizationId: string,
) {
  const sale = await prisma.sale.findFirst({
    where: { organizationId, reference },
  });

  if (!sale) {
    logger.warn({ reference, provider }, "No matching sale for webhook");
    return null;
  }

  if (sale.paymentStatus === "PAID") {
    logger.info({ saleId: sale.id }, "Sale already paid — skipping");
    return sale;
  }

  // Amount from Flutterwave is in Naira, sale amounts are in Kobo
  // Convert webhook amount to kobo for consistency
  const amountInKobo = Math.round(amount * 100);
  const newAmountPaid = sale.amountPaid + amountInKobo;
  const balanceDue = sale.totalAmount - newAmountPaid;
  const newPaymentStatus: PaymentStatus = balanceDue <= 0 ? "PAID" : "PARTIAL";
  const newStatus =
    newPaymentStatus === "PAID" ? SaleStatus.COMPLETED : sale.status;

  const updatedSale = await prisma.sale.update({
    where: { id: sale.id },
    data: {
      amountPaid: newAmountPaid,
      balanceDue: Math.max(0, balanceDue),
      paymentStatus: newPaymentStatus,
      paymentMethod:
        (paymentMethod?.toUpperCase() as PaymentMethod) || sale.paymentMethod,
      status: newStatus,
    },
    include: { invoice: true },
  });

  if (newPaymentStatus === "PAID" && updatedSale.invoice) {
    await prisma.saleInvoice.update({
      where: { id: updatedSale.invoice.id },
      data: { status: "PAID" },
    });
  }

  await auditService.log({
    action: "UPDATED",
    entity: "Sale",
    entityId: sale.id,
    organizationId,
    userId: sale.createdById || undefined,
    metadata: {
      action: "payment_webhook",
      provider,
      providerRef,
      amount: amountInKobo,
      newPaymentStatus,
    },
  });

  logger.info(
    { saleId: sale.id, reference, amount, provider, newPaymentStatus },
    "Sale payment reconciled via webhook",
  );

  return updatedSale;
}

export const paymentService = {
  // ── Process Webhook ───────────────────────────────────────────────────────
  async processWebhook(
    provider: "flutterwave" | "moniepoint",
    payload: any,
    signature: string,
    rawBody: string,
    orgSlug?: string,
  ) {
    // Resolve org if slug provided
    let organizationId: string | null = null;

    if (orgSlug) {
      const org = await prisma.organization.findUnique({
        where: { slug: orgSlug },
        include: { paymentConfig: true },
      });
      if (!org) throw new Error("Organization not found");

      organizationId = org.id;

      // Verify with org's webhook secret
      const secret =
        org.paymentConfig?.webhookSecret || flwConfig.webhookSecret;
      const algorithm = provider === "moniepoint" ? "sha512" : "sha256";

      if (!verifyHmac(secret, signature, rawBody, algorithm)) {
        throw new Error("Invalid webhook signature");
      }
    } else {
      // No org slug — use platform secret
      const secret = flwConfig.webhookSecret;
      const algorithm = provider === "moniepoint" ? "sha512" : "sha256";

      if (!verifyHmac(secret, signature, rawBody, algorithm)) {
        throw new Error("Invalid webhook signature");
      }
    }

    // Parse payload
    const parsed =
      provider === "flutterwave"
        ? parseFlutterwavePayload(payload)
        : parseMoniepointPayload(payload);

    // Idempotency check
    if (parsed.providerRef) {
      const existing = await prisma.paymentTransaction.findUnique({
        where: { reference: parsed.providerRef },
      });
      if (existing) {
        logger.info(
          { providerRef: parsed.providerRef },
          "Duplicate webhook — skipped",
        );
        return { duplicate: true };
      }
    }

    // If org not resolved via slug, try from sale reference
    if (!organizationId) {
      const matchingSale = await prisma.sale.findFirst({
        where: { reference: parsed.reference },
        select: { organizationId: true },
      });
      if (matchingSale) organizationId = matchingSale.organizationId;
    }

    // Reconcile sale
    let sale: any = null;
    if (organizationId && parsed.status === "successful") {
      sale = await reconcileSale(
        parsed.reference,
        parsed.amount,
        parsed.providerRef,
        provider,
        parsed.paymentMethod,
        organizationId,
      );
    }

    // Record transaction
    const tx = await prisma.paymentTransaction.create({
      data: {
        reference: parsed.providerRef || parsed.reference,
        provider,
        providerRef: parsed.providerRef,
        status: parsed.status,
        amount: parsed.amount,
        currency: parsed.currency,
        paymentMethod: parsed.paymentMethod,
        customerEmail: parsed.customerEmail,
        customerName: parsed.customerName,
        meta: { event: parsed.event },
        saleId: sale?.id || undefined,
        organizationId: organizationId || "",
        rawPayload: parsed.rawPayload as any,
        processedAt: new Date(),
      },
    });

    // Record platform fee if sale was reconciled
    if (sale && organizationId) {
      await recordPlatformFee(organizationId, sale.id, tx.id, parsed.amount);
    }

    logger.info(
      { provider, reference: parsed.reference, saleMatched: !!sale },
      `Payment webhook processed: ${provider}`,
    );

    return {
      processed: true,
      saleReconciled: !!sale,
      reference: parsed.reference,
    };
  },

  // ── Initialize Payment for a Sale (using org's Flutterwave account) ───────
  async initializeSalePayment(saleId: string, organizationId: string) {
    const sale = await prisma.sale.findFirst({
      where: { id: saleId, organizationId },
      include: {
        customer: true,
        organization: { include: { paymentConfig: true } },
      },
    });
    if (!sale) throw new Error("Sale not found");

    // Use org's Flutterwave keys, fall back to platform keys
    const paymentConfig = sale.organization?.paymentConfig;
    const secretKey = paymentConfig?.secretKey || flwConfig.secretKey;

    const txRef = `sale-${organizationId}-${sale.reference}`;
    const amountInNaira = sale.balanceDue / 100; // kobo to naira

    const payload = {
      tx_ref: txRef,
      amount: amountInNaira,
      currency: "NGN",
      redirect_url: `${process.env.APP_URL || "http://localhost:5173"}/dashboard/sales/${saleId}`,
      customer: {
        email:
          sale.customer?.email ||
          sale.organization?.email ||
          "customer@example.com",
        name: sale.customer
          ? `${sale.customer.firstName} ${sale.customer.lastName || ""}`.trim()
          : "Walk-in Customer",
      },
      meta: { saleId, organizationId, saleReference: sale.reference },
      customizations: {
        title: sale.organization?.name || "Payment",
        description: `Payment for ${sale.reference}`,
      },
    };

    const axios = await import("axios");
    const response = await axios.default.post(
      "https://api.flutterwave.com/v3/payments",
      payload,
      {
        headers: {
          Authorization: `Bearer ${secretKey}`,
          "Content-Type": "application/json",
        },
      },
    );

    if (response.data.status !== "success") {
      throw new Error("Failed to initialize payment: " + response.data.message);
    }

    return {
      paymentLink: response.data.data.link,
      txRef,
    };
  },

  // ── Get/Create Org Payment Config ─────────────────────────────────────────
  async getPaymentConfig(organizationId: string) {
    let config = await prisma.organizationPaymentConfig.findUnique({
      where: { organizationId },
    });
    if (!config) {
      config = await prisma.organizationPaymentConfig.create({
        data: { organizationId, provider: "flutterwave", isActive: false },
      });
    }
    // Never return secretKey
    const { secretKey, ...safe } = config;
    return {
      ...safe,
      hasSecretKey: !!secretKey,
      hasWebhookSecret: !!config.webhookSecret,
    };
  },

  async savePaymentConfig(
    organizationId: string,
    data: {
      provider?: string;
      publicKey?: string;
      secretKey?: string;
      webhookSecret?: string;
      encryptionKey?: string;
      isActive?: boolean;
    },
  ) {
    return prisma.organizationPaymentConfig.upsert({
      where: { organizationId },
      create: { organizationId, ...data },
      update: data,
    });
  },
};
