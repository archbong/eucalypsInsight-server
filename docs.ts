import {
  OpenAPIRegistry,
  OpenApiGeneratorV3,
} from "@asteasolutions/zod-to-openapi";
import { z } from "zod";
import { extendZodWithOpenApi } from "@asteasolutions/zod-to-openapi";
import {
  registerSchema,
  loginSchema,
  refreshTokenSchema,
} from "@v1/system/auth/auth.validator";
import { getLogsSchema } from "@v1/system/audit/audit.validator";
import {
  createPlanSchema,
  initializePaymentSchema,
  verifyPaymentSchema,
} from "@v1/system/billing/billing.validator";
import {
  createOrgSchema,
  inviteMemberSchema,
  updateMemberRoleSchema,
  acceptInviteSchema,
} from "@v1/system/org/org.validator";
import {
  createBlogCategorySchema,
  updateBlogCategorySchema,
  createBlogTagSchema,
  createBlogPostSchema,
  updateBlogPostSchema,
  createCommentSchema,
  updateCommentStatusSchema,
  subscribeNewsletterSchema,
} from "@v1/public/blog/blog.validator";
import {
  createProductSchema,
  updateProductSchema,
  createCategorySchema,
  createSupplierSchema,
} from "@v1/public/product/product.validator";
import {
  stockMovementSchema as inventoryStockMovementSchema,
  stockTransferSchema as inventoryStockTransferSchema,
  createPurchaseOrderSchema,
  receivePurchaseOrderSchema,
  updatePurchaseOrderStatusSchema,
  inventoryQuerySchema,
} from "@v1/internal/inventory/inventory.validator";
import {
  createWarehouseSchema,
  updateWarehouseSchema,
} from "@v1/internal/warehouse/warehouse.validator";
import {
  createNotificationSchema,
  markAsReadSchema,
  archiveNotificationsSchema,
  notificationQuerySchema,
  notificationPreferencesSchema,
  updatePreferencesSchema,
} from "@v1/system/notification/notification.validator";
import {
  createCustomerSchema,
  updateCustomerSchema,
  customerQuerySchema,
} from "@v1/internal/customer/customer.validator";
import {
  createSaleSchema,
  updateSaleStatusSchema,
  updatePaymentSchema,
  saleQuerySchema,
} from "@v1/internal/sale/sale.validator";
import { updateDeliverySchema } from "@v1/internal/delivery/delivery.validator";
import {
  analyticsFiltersSchema,
  exportAnalyticsSchema,
} from "@v1/internal/analytics/analytics.validator";
import {
  contactSchema,
  contactQuerySchema,
} from "@v1/public/contact/contact.validator";

extendZodWithOpenApi(z);

const registry = new OpenAPIRegistry();

// ==================== Common Schemas ====================
const errorSchema = registry.register(
  "Error",
  z.object({
    error: z.string().openapi({ example: "Invalid request" }),
    message: z.string().openapi({ example: "The provided data is invalid" }),
    details: z
      .any()
      .optional()
      .openapi({ example: { field: "email", issue: "Already taken" } }),
  }),
);

const successSchema = registry.register(
  "Success",
  z.object({
    success: z.boolean().openapi({ example: true }),
    message: z
      .string()
      .openapi({ example: "Operation completed successfully" }),
    data: z.any().optional(),
  }),
);

const paginatedResponseSchema = <T extends z.ZodTypeAny>(itemSchema: T) =>
  z.object({
    items: z.array(itemSchema),
    total: z.number().openapi({ example: 100 }),
    page: z.number().openapi({ example: 1 }),
    limit: z.number().openapi({ example: 20 }),
    hasNext: z.boolean().openapi({ example: true }),
    hasPrev: z.boolean().openapi({ example: false }),
  });

const notificationSchema = registry.register(
  "Notification",
  z.object({
    id: z.string(),
    type: z.string(),
    title: z.string(),
    message: z.string(),
    data: z.any().optional(),
    priority: z.string(),
    actionUrl: z.string().optional(),
    actionLabel: z.string().optional(),
    isRead: z.boolean(),
    isArchived: z.boolean(),
    readAt: z.string().datetime().optional(),
    archivedAt: z.string().datetime().optional(),
    createdAt: z.string().datetime(),
    expiresAt: z.string().datetime().optional(),
  }),
);

const notificationPreferencesSchemaRegistered = registry.register(
  "NotificationPreferences",
  notificationPreferencesSchema,
);

const customerSchema = registry.register(
  "Customer",
  z.object({
    id: z.string(),
    type: z.string(),
    firstName: z.string(),
    lastName: z.string().optional(),
    email: z.string().optional(),
    phone: z.string().optional(),
    address: z.string().optional(),
    city: z.string().optional(),
    state: z.string().optional(),
    notes: z.string().optional(),
    totalPurchases: z.number().optional(),
    totalSpent: z.number().optional(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  }),
);

const saleSchema = registry.register(
  "Sale",
  z.object({
    id: z.string(),
    invoiceNumber: z.string(),
    customerId: z.string().optional(),
    customerName: z.string().optional(),
    items: z.any(),
    subtotal: z.number(),
    discount: z.number(),
    tax: z.number(),
    total: z.number(),
    amountPaid: z.number(),
    balance: z.number(),
    paymentMethod: z.string(),
    status: z.string(),
    paymentStatus: z.string(),
    notes: z.string().optional(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  }),
);

const deliverySchema = registry.register(
  "Delivery",
  z.object({
    id: z.string(),
    saleId: z.string(),
    status: z.string(),
    trackingNumber: z.string().optional(),
    deliveryAddress: z.string(),
    city: z.string().optional(),
    state: z.string().optional(),
    deliveryFee: z.number(),
    estimatedAt: z.string().datetime().optional(),
    dispatchedAt: z.string().datetime().optional(),
    deliveredAt: z.string().datetime().optional(),
    notes: z.string().optional(),
    assignedToId: z.string().optional(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  }),
);

const analyticsResultSchema = registry.register(
  "AnalyticsResult",
  z.object({
    labels: z.array(z.string()),
    datasets: z.array(
      z.object({
        label: z.string(),
        data: z.array(z.number()),
      }),
    ),
    summary: z.record(z.string(), z.any()).optional(),
  }),
);

const blogPostSchema = registry.register(
  "BlogPost",
  z.object({
    id: z.string(),
    title: z.string(),
    slug: z.string(),
    excerpt: z.string().optional(),
    content: z.string(),
    coverImage: z.string().optional(),
    status: z.string(),
    isFeatured: z.boolean(),
    isPinned: z.boolean(),
    isInternal: z.boolean(),
    authorId: z.string(),
    authorName: z.string().optional(),
    categoryId: z.string().optional(),
    categoryName: z.string().optional(),
    tags: z.any().optional(),
    metaTitle: z.string().optional(),
    metaDescription: z.string().optional(),
    metaKeywords: z.string().optional(),
    viewCount: z.number().optional(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
    publishedAt: z.string().datetime().optional(),
  }),
);

const blogCategorySchema = registry.register(
  "BlogCategory",
  z.object({
    id: z.string(),
    name: z.string(),
    slug: z.string(),
    description: z.string().optional(),
    postCount: z.number().optional(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  }),
);

const blogTagSchema = registry.register(
  "BlogTag",
  z.object({
    id: z.string(),
    name: z.string(),
    slug: z.string(),
    postCount: z.number().optional(),
    createdAt: z.string().datetime(),
  }),
);

const blogCommentSchema = registry.register(
  "BlogComment",
  z.object({
    id: z.string(),
    content: z.string(),
    postId: z.string(),
    userId: z.string().optional(),
    guestName: z.string().optional(),
    guestEmail: z.string().optional(),
    parentId: z.string().optional(),
    status: z.string(),
    createdAt: z.string().datetime(),
  }),
);

const subscriberSchema = registry.register(
  "Subscriber",
  z.object({
    id: z.string(),
    email: z.string(),
    firstName: z.string().optional(),
    isConfirmed: z.boolean(),
    confirmedAt: z.string().datetime().optional(),
    createdAt: z.string().datetime(),
  }),
);

const internalContactSchema = registry.register(
  "InternalContact",
  z.object({
    id: z.string(),
    name: z.string(),
    email: z.string(),
    subject: z.string(),
    message: z.string(),
    isRead: z.boolean(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  }),
);

const publicProductSchema = registry.register(
  "PublicProduct",
  z.object({
    id: z.string(),
    name: z.string(),
    description: z.string().optional(),
    sku: z.string().optional(),
    unit: z.string(),
    sellingPrice: z.number(),
    categoryId: z.string().optional(),
    categoryName: z.string().optional(),
    images: z.any().optional(),
    variants: z.any().optional(),
    isActive: z.boolean(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  }),
);

// ==================== Authentication ====================
registry.registerPath({
  method: "post",
  path: "/api/v1/system/auth/register",
  summary: "Register a new user",
  description: "Creates a new user account with the provided information",
  tags: ["System APIs"],
  request: {
    body: {
      content: {
        "application/json": {
          schema: registerSchema,
        },
      },
    },
  },
  responses: {
    201: {
      description: "User created successfully",
      content: {
        "application/json": {
          schema: z.object({
            user: z.object({
              id: z.string(),
              email: z.string(),
              firstName: z.string(),
              lastName: z.string(),
            }),
            tokens: z.object({
              accessToken: z.string(),
              refreshToken: z.string(),
            }),
          }),
        },
      },
    },
    400: {
      description: "Bad request - invalid input",
      content: { "application/json": { schema: errorSchema } },
    },
    409: {
      description: "Conflict - email already exists",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/v1/system/auth/login",
  summary: "User login",
  description: "Authenticate user and return access tokens",
  tags: ["System APIs"],
  request: {
    body: {
      content: {
        "application/json": {
          schema: loginSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: "Login successful",
      content: {
        "application/json": {
          schema: z.object({
            user: z.object({
              id: z.string(),
              email: z.string(),
              firstName: z.string(),
              lastName: z.string(),
            }),
            tokens: z.object({
              accessToken: z.string(),
              refreshToken: z.string(),
            }),
          }),
        },
      },
    },
    401: {
      description: "Unauthorized - invalid credentials",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/v1/system/auth/refresh",
  summary: "Refresh access token",
  description: "Get a new access token using a refresh token",
  tags: ["System APIs"],
  request: {
    body: {
      content: {
        "application/json": {
          schema: refreshTokenSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: "Token refreshed successfully",
      content: {
        "application/json": {
          schema: z.object({
            accessToken: z.string(),
            refreshToken: z.string(),
          }),
        },
      },
    },
    401: {
      description: "Unauthorized - invalid refresh token",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/v1/system/auth/logout",
  summary: "Logout user",
  description: "Invalidate the current refresh token",
  tags: ["System APIs"],
  security: [{ bearerAuth: [] }],
  responses: {
    200: {
      description: "Logged out successfully",
      content: {
        "application/json": {
          schema: successSchema,
        },
      },
    },
    401: {
      description: "Unauthorized - invalid token",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

// ==================== Organizations ====================
const orgSchema = registry.register(
  "Organization",
  z.object({
    id: z.string(),
    name: z.string(),
    slug: z.string(),
    logo: z.string().optional(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  }),
);

const orgMemberSchema = registry.register(
  "OrganizationMember",
  z.object({
    id: z.string(),
    userId: z.string(),
    email: z.string(),
    firstName: z.string(),
    lastName: z.string(),
    role: z.enum(["OWNER", "ADMIN", "MEMBER"]),
    joinedAt: z.string().datetime(),
  }),
);

registry.registerPath({
  method: "get",
  path: "/api/v1/system/orgs",
  summary: "Get user organizations",
  description: "Get all organizations the authenticated user belongs to",
  tags: ["System APIs"],
  security: [{ bearerAuth: [] }],
  responses: {
    200: {
      description: "Organizations retrieved successfully",
      content: {
        "application/json": {
          schema: z.object({
            organizations: z.array(orgSchema),
          }),
        },
      },
    },
    401: {
      description: "Unauthorized - authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/v1/system/orgs",
  summary: "Create organization",
  description: "Create a new organization",
  tags: ["System APIs"],
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: {
        "application/json": {
          schema: createOrgSchema,
        },
      },
    },
  },
  responses: {
    201: {
      description: "Organization created successfully",
      content: {
        "application/json": {
          schema: z.object({
            organization: orgSchema,
          }),
        },
      },
    },
    400: {
      description: "Bad request - invalid input",
      content: { "application/json": { schema: errorSchema } },
    },
    401: {
      description: "Unauthorized - authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/v1/system/orgs/accept-invite",
  summary: "Accept organization invite",
  description: "Accept an invitation to join an organization",
  tags: ["System APIs"],
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: {
        "application/json": {
          schema: acceptInviteSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: "Invite accepted successfully",
      content: {
        "application/json": {
          schema: successSchema,
        },
      },
    },
    400: {
      description: "Bad request - invalid or expired invite token",
      content: { "application/json": { schema: errorSchema } },
    },
    401: {
      description: "Unauthorized - authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Invite not found or expired",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/system/orgs/{slug}",
  summary: "Get organization details",
  description: "Get organization details and member list",
  tags: ["System APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  responses: {
    200: {
      description: "Organization retrieved successfully",
      content: {
        "application/json": {
          schema: z.object({
            organization: orgSchema,
            members: z.array(orgMemberSchema),
          }),
        },
      },
    },
    401: {
      description: "Unauthorized - authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    403: {
      description: "Forbidden - not a member of this organization",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Organization not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "delete",
  path: "/api/v1/system/orgs/{slug}",
  summary: "Delete organization",
  description:
    "Delete an organization and all associated data (OWNER role required). This action is irreversible.",
  tags: ["System APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  responses: {
    200: {
      description: "Organization deleted successfully",
      content: {
        "application/json": {
          schema: successSchema,
        },
      },
    },
    401: {
      description: "Unauthorized - authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    403: {
      description: "Forbidden - requires OWNER role",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Organization not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/v1/system/orgs/{slug}/invite",
  summary: "Invite member",
  description:
    "Invite a new member to the organization (OWNER/ADMIN role required)",
  tags: ["System APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  request: {
    body: {
      content: {
        "application/json": {
          schema: inviteMemberSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: "Invite sent successfully",
      content: {
        "application/json": {
          schema: successSchema,
        },
      },
    },
    400: {
      description: "Bad request - invalid input",
      content: { "application/json": { schema: errorSchema } },
    },
    401: {
      description: "Unauthorized - authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    403: {
      description: "Forbidden - requires OWNER/ADMIN role",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Organization not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "patch",
  path: "/api/v1/system/orgs/{slug}/members/{userId}/role",
  summary: "Update member role",
  description:
    "Update a member's role in the organization (OWNER role required)",
  tags: ["System APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
    {
      name: "userId",
      in: "path",
      required: true,
      description: "User ID",
      schema: { type: "string", example: "user_123456" },
    },
  ],
  request: {
    body: {
      content: {
        "application/json": {
          schema: updateMemberRoleSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: "Member role updated successfully",
      content: {
        "application/json": {
          schema: successSchema,
        },
      },
    },
    400: {
      description: "Bad request - invalid input",
      content: { "application/json": { schema: errorSchema } },
    },
    401: {
      description: "Unauthorized - authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    403: {
      description: "Forbidden - requires OWNER role",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Organization or member not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "delete",
  path: "/api/v1/system/orgs/{slug}/members/{userId}",
  summary: "Remove member",
  description:
    "Remove a member from the organization (OWNER/ADMIN role required)",
  tags: ["System APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
    {
      name: "userId",
      in: "path",
      required: true,
      description: "User ID to remove",
      schema: { type: "string", example: "user_123456" },
    },
  ],
  responses: {
    200: {
      description: "Member removed successfully",
      content: {
        "application/json": {
          schema: successSchema,
        },
      },
    },
    401: {
      description: "Unauthorized - authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    403: {
      description: "Forbidden - requires OWNER/ADMIN role",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Organization or member not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

// ==================== Billing ====================
const planSchema = registry.register(
  "Plan",
  z.object({
    id: z.string(),
    name: z.string(),
    description: z.string().optional(),
    monthlyPriceInCents: z.number(),
    yearlyPriceInCents: z.number(),
    maxMembers: z.number(),
    maxProjects: z.number(),
    features: z.array(z.string()),
    isActive: z.boolean(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  }),
);

const subscriptionSchema = registry.register(
  "Subscription",
  z.object({
    id: z.string(),
    planId: z.string(),
    organizationId: z.string(),
    status: z.enum(["ACTIVE", "PAST_DUE", "CANCELED", "EXPIRED", "TRIALING"]),
    billingInterval: z.enum(["MONTHLY", "YEARLY"]),
    currentPeriodStart: z.string().datetime(),
    currentPeriodEnd: z.string().datetime(),
    cancelAtPeriodEnd: z.boolean(),
    createdAt: z.string().datetime(),
    updatedAt: z.string().datetime(),
  }),
);

registry.registerPath({
  method: "get",
  path: "/api/v1/system/billing/plans",
  summary: "Get all billing plans",
  description: "Get all active billing plans available for subscription",
  tags: ["System APIs"],
  responses: {
    200: {
      description: "Plans retrieved successfully",
      content: {
        "application/json": {
          schema: z.object({
            plans: z.array(planSchema),
          }),
        },
      },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/v1/system/billing/plans",
  summary: "Create billing plan",
  description: "Create a new billing plan (admin only)",
  tags: ["System APIs"],
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: {
        "application/json": {
          schema: createPlanSchema,
        },
      },
    },
  },
  responses: {
    201: {
      description: "Plan created successfully",
      content: {
        "application/json": {
          schema: z.object({
            plan: planSchema,
          }),
        },
      },
    },
    400: {
      description: "Bad request - invalid input",
      content: { "application/json": { schema: errorSchema } },
    },
    401: {
      description: "Unauthorized - authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    403: {
      description: "Forbidden - admin only",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/v1/system/billing/webhook",
  summary: "Billing webhook",
  description:
    "Handle incoming webhook events from the payment provider (Flutterwave). No authentication required.",
  tags: ["System APIs"],
  request: {
    body: {
      content: {
        "application/json": {
          schema: z.object({}),
        },
      },
    },
  },
  responses: {
    200: {
      description: "Webhook processed successfully",
      content: {
        "application/json": {
          schema: successSchema,
        },
      },
    },
    400: {
      description: "Bad request - invalid webhook payload",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/system/billing/verify",
  summary: "Verify payment",
  description:
    "Verify a payment transaction after redirect from the payment gateway",
  tags: ["System APIs"],
  request: {
    query: verifyPaymentSchema,
  },
  responses: {
    200: {
      description: "Payment verified successfully",
      content: {
        "application/json": {
          schema: z.object({
            success: z.boolean(),
            message: z.string(),
            subscription: subscriptionSchema,
          }),
        },
      },
    },
    400: {
      description: "Bad request - invalid or missing transaction reference",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Transaction not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/v1/system/billing/{slug}/subscribe",
  summary: "Subscribe to plan",
  description:
    "Initialize payment and subscribe organization to a plan (OWNER role required)",
  tags: ["System APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  request: {
    body: {
      content: {
        "application/json": {
          schema: initializePaymentSchema,
        },
      },
    },
  },
  responses: {
    200: {
      description: "Payment initialized successfully",
      content: {
        "application/json": {
          schema: z.object({
            paymentUrl: z.string(),
            reference: z.string(),
          }),
        },
      },
    },
    400: {
      description: "Bad request - invalid input",
      content: { "application/json": { schema: errorSchema } },
    },
    401: {
      description: "Unauthorized - authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    403: {
      description: "Forbidden - requires OWNER role",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Organization not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/system/billing/{slug}/subscription",
  summary: "Get subscription",
  description:
    "Get the current subscription details for an organization (OWNER/ADMIN role required)",
  tags: ["System APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  responses: {
    200: {
      description: "Subscription retrieved successfully",
      content: {
        "application/json": {
          schema: z.object({
            subscription: subscriptionSchema,
            plan: planSchema,
          }),
        },
      },
    },
    401: {
      description: "Unauthorized - authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    403: {
      description: "Forbidden - not a member of this organization",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Organization not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "delete",
  path: "/api/v1/system/billing/{slug}/subscription",
  summary: "Cancel subscription",
  description:
    "Cancel the organization subscription (OWNER role required). Subscription will remain active until period end.",
  tags: ["System APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  responses: {
    200: {
      description: "Subscription cancelled successfully",
      content: {
        "application/json": {
          schema: successSchema,
        },
      },
    },
    401: {
      description: "Unauthorized - authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    403: {
      description: "Forbidden - requires OWNER role",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Organization not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

// ==================== Audit ====================
const auditLogSchema = registry.register(
  "AuditLog",
  z.object({
    id: z.string(),
    action: z.string(),
    entity: z.string(),
    entityId: z.string(),
    userId: z.string(),
    userEmail: z.string(),
    oldData: z.any().optional(),
    newData: z.any().optional(),
    ipAddress: z.string().optional(),
    userAgent: z.string().optional(),
    createdAt: z.string().datetime(),
  }),
);

registry.registerPath({
  method: "get",
  path: "/api/v1/system/audit/{slug}/logs",
  summary: "Get audit logs",
  description:
    "Get paginated audit logs for an organization (OWNER/ADMIN role required)",
  tags: ["System APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
    {
      name: "action",
      in: "query",
      required: false,
      description: "Filter by action type",
      schema: { type: "string" },
    },
    {
      name: "entity",
      in: "query",
      required: false,
      description: "Filter by entity type",
      schema: { type: "string" },
    },
    {
      name: "userId",
      in: "query",
      required: false,
      description: "Filter by user ID",
      schema: { type: "string" },
    },
    {
      name: "startDate",
      in: "query",
      required: false,
      description: "Filter logs starting from this date",
      schema: { type: "string", format: "date-time" },
    },
    {
      name: "endDate",
      in: "query",
      required: false,
      description: "Filter logs up to this date",
      schema: { type: "string", format: "date-time" },
    },
    {
      name: "page",
      in: "query",
      required: false,
      description: "Page number",
      schema: { type: "integer", example: 1 },
    },
    {
      name: "limit",
      in: "query",
      required: false,
      description: "Items per page",
      schema: { type: "integer", example: 20 },
    },
  ],
  responses: {
    200: {
      description: "Audit logs retrieved successfully",
      content: {
        "application/json": {
          schema: paginatedResponseSchema(auditLogSchema),
        },
      },
    },
    401: {
      description: "Unauthorized - authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    403: {
      description: "Forbidden - requires OWNER/ADMIN role",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Organization not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/system/audit/{slug}/logs/{id}",
  summary: "Get audit log details",
  description:
    "Get details of a specific audit log entry (OWNER/ADMIN role required)",
  tags: ["System APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
    {
      name: "id",
      in: "path",
      required: true,
      description: "Audit log entry ID",
      schema: { type: "string", example: "log_abc123" },
    },
  ],
  responses: {
    200: {
      description: "Audit log details retrieved successfully",
      content: {
        "application/json": {
          schema: successSchema,
        },
      },
    },
    401: {
      description: "Unauthorized - authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    403: {
      description: "Forbidden - requires OWNER/ADMIN role",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Organization not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

// ==================== Notifications ====================
registry.registerPath({
  method: "get",
  path: "/api/v1/system/notifications/{slug}",
  summary: "List notifications",
  description: "Get paginated list of notifications for an organization.",
  tags: ["System APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  request: { query: notificationQuerySchema },
  responses: {
    200: {
      description: "Notifications retrieved",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/v1/system/notifications/{slug}",
  summary: "Create notification",
  description: "Create a new notification for the organization.",
  tags: ["System APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  request: {
    body: {
      content: { "application/json": { schema: createNotificationSchema } },
    },
  },
  responses: {
    201: {
      description: "Notification created",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    403: {
      description: "Insufficient permissions",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/system/notifications/{slug}/{notificationId}",
  summary: "Get notification",
  description: "Get a specific notification by ID.",
  tags: ["System APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
    {
      name: "notificationId",
      in: "path",
      required: true,
      description: "Notification ID",
      schema: { type: "string" },
    },
  ],
  responses: {
    200: {
      description: "Notification details",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Notification not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "delete",
  path: "/api/v1/system/notifications/{slug}/{notificationId}",
  summary: "Delete notification",
  description: "Delete a specific notification by ID.",
  tags: ["System APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
    {
      name: "notificationId",
      in: "path",
      required: true,
      description: "Notification ID",
      schema: { type: "string" },
    },
  ],
  responses: {
    200: {
      description: "Notification deleted",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Notification not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "patch",
  path: "/api/v1/system/notifications/{slug}/read",
  summary: "Mark notifications as read",
  description: "Mark specific notifications or all notifications as read.",
  tags: ["System APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  request: {
    body: { content: { "application/json": { schema: markAsReadSchema } } },
  },
  responses: {
    200: {
      description: "Notifications marked as read",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "patch",
  path: "/api/v1/system/notifications/{slug}/read-all",
  summary: "Mark all as read",
  description: "Mark all unread notifications as read.",
  tags: ["System APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  responses: {
    200: {
      description: "All notifications marked as read",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "patch",
  path: "/api/v1/system/notifications/{slug}/archive",
  summary: "Archive notifications",
  description: "Archive specific or all notifications.",
  tags: ["System APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  request: {
    body: {
      content: { "application/json": { schema: archiveNotificationsSchema } },
    },
  },
  responses: {
    200: {
      description: "Notifications archived",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "delete",
  path: "/api/v1/system/notifications/{slug}/archived",
  summary: "Clear archived notifications",
  description: "Permanently delete all archived notifications.",
  tags: ["System APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  responses: {
    200: {
      description: "Archived notifications cleared",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/system/notifications/{slug}/preferences",
  summary: "Get notification preferences",
  description: "Get notification preferences for the organization.",
  tags: ["System APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  responses: {
    200: {
      description: "Preferences retrieved",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "patch",
  path: "/api/v1/system/notifications/{slug}/preferences",
  summary: "Update notification preferences",
  description: "Update notification preferences for the organization.",
  tags: ["System APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  request: {
    body: {
      content: { "application/json": { schema: updatePreferencesSchema } },
    },
  },
  responses: {
    200: {
      description: "Preferences updated",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/system/notifications/{slug}/stats",
  summary: "Get notification statistics",
  description: "Get notification statistics for the organization.",
  tags: ["System APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  responses: {
    200: {
      description: "Stats retrieved",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/system/notifications/{slug}/unread-count",
  summary: "Get unread notification count",
  description: "Get count of unread notifications.",
  tags: ["System APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  responses: {
    200: {
      description: "Unread count retrieved",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/system/blog/stats",
  summary: "Get blog statistics",
  description:
    "Get platform-level blog statistics. Requires SYSTEM_ADMIN role.",
  tags: ["System APIs"],
  security: [{ bearerAuth: [] }],
  responses: {
    200: {
      description: "Blog stats retrieved",
      content: { "application/json": { schema: successSchema } },
    },
  },
});

// ==================== Warehouse (Internal) ====================
registry.registerPath({
  method: "post",
  path: "/api/v1/internal/warehouse/{slug}",
  summary: "Create warehouse",
  description: "Create a new warehouse for an organization.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  request: {
    body: {
      content: { "application/json": { schema: createWarehouseSchema } },
    },
  },
  responses: {
    201: {
      description: "Warehouse created",
      content: { "application/json": { schema: successSchema } },
    },
    400: {
      description: "Invalid request",
      content: { "application/json": { schema: errorSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/internal/warehouse/{slug}",
  summary: "Get warehouse",
  description: "Get warehouse details.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  responses: {
    200: {
      description: "Warehouse details",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Warehouse not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "put",
  path: "/api/v1/internal/warehouse/{slug}",
  summary: "Update warehouse",
  description: "Update warehouse details.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  request: {
    body: {
      content: { "application/json": { schema: updateWarehouseSchema } },
    },
  },
  responses: {
    200: {
      description: "Warehouse updated",
      content: { "application/json": { schema: successSchema } },
    },
    400: {
      description: "Invalid request",
      content: { "application/json": { schema: errorSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Warehouse not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/internal/warehouse/{slug}/stats",
  summary: "Get warehouse statistics",
  description: "Get statistics for a warehouse.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  responses: {
    200: {
      description: "Warehouse stats retrieved",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

// ==================== Inventory (Internal) ====================
registry.registerPath({
  method: "post",
  path: "/api/v1/internal/inventory/{slug}/movement",
  summary: "Record stock movement",
  description: "Record a stock movement (in/out/adjustment) for inventory.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  request: {
    body: {
      content: { "application/json": { schema: inventoryStockMovementSchema } },
    },
  },
  responses: {
    201: {
      description: "Movement recorded",
      content: { "application/json": { schema: successSchema } },
    },
    400: {
      description: "Invalid request",
      content: { "application/json": { schema: errorSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/v1/internal/inventory/{slug}/transfer",
  summary: "Create stock transfer",
  description: "Create a stock transfer between warehouses.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  request: {
    body: {
      content: { "application/json": { schema: inventoryStockTransferSchema } },
    },
  },
  responses: {
    201: {
      description: "Transfer created",
      content: { "application/json": { schema: successSchema } },
    },
    400: {
      description: "Invalid request",
      content: { "application/json": { schema: errorSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "patch",
  path: "/api/v1/internal/inventory/{slug}/transfer/{transferId}",
  summary: "Update transfer status",
  description: "Update the status of a stock transfer.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
    {
      name: "transferId",
      in: "path",
      required: true,
      description: "Transfer ID",
      schema: { type: "string" },
    },
  ],
  responses: {
    200: {
      description: "Transfer updated",
      content: { "application/json": { schema: successSchema } },
    },
    400: {
      description: "Invalid request",
      content: { "application/json": { schema: errorSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Transfer not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/v1/internal/inventory/{slug}/purchase-orders",
  summary: "Create purchase order",
  description: "Create a new purchase order.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  request: {
    body: {
      content: { "application/json": { schema: createPurchaseOrderSchema } },
    },
  },
  responses: {
    201: {
      description: "Purchase order created",
      content: { "application/json": { schema: successSchema } },
    },
    400: {
      description: "Invalid request",
      content: { "application/json": { schema: errorSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "patch",
  path: "/api/v1/internal/inventory/{slug}/purchase-orders/{poId}",
  summary: "Receive purchase order",
  description: "Receive items from a purchase order.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
    {
      name: "poId",
      in: "path",
      required: true,
      description: "Purchase Order ID",
      schema: { type: "string" },
    },
  ],
  request: {
    body: {
      content: { "application/json": { schema: receivePurchaseOrderSchema } },
    },
  },
  responses: {
    200: {
      description: "Purchase order received",
      content: { "application/json": { schema: successSchema } },
    },
    400: {
      description: "Invalid request",
      content: { "application/json": { schema: errorSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Purchase order not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

// ==================== Customers (Internal) ====================
registry.registerPath({
  method: "get",
  path: "/api/v1/internal/customers/{slug}",
  summary: "List customers",
  description: "Get paginated list of customers for an organization.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  request: { query: customerQuerySchema },
  responses: {
    200: {
      description: "Customers retrieved",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/internal/customers/{slug}/stats",
  summary: "Get customer statistics",
  description: "Get customer statistics for the organization.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  responses: {
    200: {
      description: "Customer stats retrieved",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/v1/internal/customers/{slug}",
  summary: "Create customer",
  description: "Create a new customer.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  request: {
    body: { content: { "application/json": { schema: createCustomerSchema } } },
  },
  responses: {
    201: {
      description: "Customer created",
      content: { "application/json": { schema: successSchema } },
    },
    400: {
      description: "Invalid request",
      content: { "application/json": { schema: errorSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "patch",
  path: "/api/v1/internal/customers/{slug}/{customerId}",
  summary: "Update customer",
  description: "Update customer details.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
    {
      name: "customerId",
      in: "path",
      required: true,
      description: "Customer ID",
      schema: { type: "string" },
    },
  ],
  request: {
    body: { content: { "application/json": { schema: updateCustomerSchema } } },
  },
  responses: {
    200: {
      description: "Customer updated",
      content: { "application/json": { schema: successSchema } },
    },
    400: {
      description: "Invalid request",
      content: { "application/json": { schema: errorSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Customer not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "delete",
  path: "/api/v1/internal/customers/{slug}/{customerId}",
  summary: "Delete customer",
  description: "Delete a customer.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
    {
      name: "customerId",
      in: "path",
      required: true,
      description: "Customer ID",
      schema: { type: "string" },
    },
  ],
  responses: {
    200: {
      description: "Customer deleted",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Customer not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

// ==================== Sales (Internal) ====================
registry.registerPath({
  method: "get",
  path: "/api/v1/internal/sales/{slug}",
  summary: "List sales",
  description: "Get paginated list of sales for an organization.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  request: { query: saleQuerySchema },
  responses: {
    200: {
      description: "Sales retrieved",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/v1/internal/sales/{slug}",
  summary: "Create sale",
  description: "Create a new sale order.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  request: {
    body: { content: { "application/json": { schema: createSaleSchema } } },
  },
  responses: {
    201: {
      description: "Sale created",
      content: { "application/json": { schema: successSchema } },
    },
    400: {
      description: "Invalid request",
      content: { "application/json": { schema: errorSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/internal/sales/{slug}/{saleId}",
  summary: "Get sale",
  description: "Get details of a specific sale.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
    {
      name: "saleId",
      in: "path",
      required: true,
      description: "Sale ID",
      schema: { type: "string" },
    },
  ],
  responses: {
    200: {
      description: "Sale details",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Sale not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "patch",
  path: "/api/v1/internal/sales/{slug}/{saleId}/status",
  summary: "Update sale status",
  description: "Update the status of a sale.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
    {
      name: "saleId",
      in: "path",
      required: true,
      description: "Sale ID",
      schema: { type: "string" },
    },
  ],
  request: {
    body: {
      content: { "application/json": { schema: updateSaleStatusSchema } },
    },
  },
  responses: {
    200: {
      description: "Sale status updated",
      content: { "application/json": { schema: successSchema } },
    },
    400: {
      description: "Invalid request",
      content: { "application/json": { schema: errorSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Sale not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "patch",
  path: "/api/v1/internal/sales/{slug}/{saleId}/payment",
  summary: "Update payment",
  description: "Update payment details for a sale.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
    {
      name: "saleId",
      in: "path",
      required: true,
      description: "Sale ID",
      schema: { type: "string" },
    },
  ],
  request: {
    body: { content: { "application/json": { schema: updatePaymentSchema } } },
  },
  responses: {
    200: {
      description: "Payment updated",
      content: { "application/json": { schema: successSchema } },
    },
    400: {
      description: "Invalid request",
      content: { "application/json": { schema: errorSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Sale not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "delete",
  path: "/api/v1/internal/sales/{slug}/{saleId}",
  summary: "Delete sale",
  description: "Delete a sale record.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
    {
      name: "saleId",
      in: "path",
      required: true,
      description: "Sale ID",
      schema: { type: "string" },
    },
  ],
  responses: {
    200: {
      description: "Sale deleted",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Sale not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/internal/sales/{slug}/stats",
  summary: "Get sales statistics",
  description: "Get sales statistics for the organization.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  responses: {
    200: {
      description: "Sales stats retrieved",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

// ==================== Delivery (Internal) ====================
registry.registerPath({
  method: "patch",
  path: "/api/v1/internal/deliveries/{slug}/{deliveryId}",
  summary: "Update delivery",
  description: "Update delivery details.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
    {
      name: "deliveryId",
      in: "path",
      required: true,
      description: "Delivery ID",
      schema: { type: "string" },
    },
  ],
  request: {
    body: { content: { "application/json": { schema: updateDeliverySchema } } },
  },
  responses: {
    200: {
      description: "Delivery updated",
      content: { "application/json": { schema: successSchema } },
    },
    400: {
      description: "Invalid request",
      content: { "application/json": { schema: errorSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Delivery not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

// ==================== Analytics (Internal) ====================
registry.registerPath({
  method: "get",
  path: "/api/v1/internal/analytics/public/metrics",
  summary: "Get public metrics",
  description: "Get public-facing analytics metrics.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  request: { query: analyticsFiltersSchema },
  responses: {
    200: {
      description: "Metrics retrieved",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/internal/analytics/public/revenue",
  summary: "Get public revenue",
  description: "Get public-facing revenue analytics.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  request: { query: analyticsFiltersSchema },
  responses: {
    200: {
      description: "Revenue data retrieved",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/internal/analytics/public/customers/acquisition",
  summary: "Get public customer acquisition",
  description: "Get public-facing customer acquisition analytics.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  request: { query: analyticsFiltersSchema },
  responses: {
    200: {
      description: "Acquisition data retrieved",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/internal/analytics/internal/metrics",
  summary: "Get internal metrics",
  description: "Get internal analytics metrics.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  request: { query: analyticsFiltersSchema },
  responses: {
    200: {
      description: "Metrics retrieved",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/internal/analytics/internal/revenue",
  summary: "Get internal revenue",
  description: "Get internal revenue analytics.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  request: { query: analyticsFiltersSchema },
  responses: {
    200: {
      description: "Revenue data retrieved",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/internal/analytics/internal/customers/acquisition",
  summary: "Get customer acquisition",
  description: "Get customer acquisition analytics.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  request: { query: analyticsFiltersSchema },
  responses: {
    200: {
      description: "Acquisition data retrieved",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/internal/analytics/internal/customers/top",
  summary: "Get top customers",
  description: "Get top customers analytics.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  request: { query: analyticsFiltersSchema },
  responses: {
    200: {
      description: "Top customers retrieved",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/internal/analytics/internal/inventory",
  summary: "Get inventory analytics",
  description: "Get inventory analytics data.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  request: { query: analyticsFiltersSchema },
  responses: {
    200: {
      description: "Inventory analytics retrieved",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/internal/analytics/internal/channels",
  summary: "Get channel analytics",
  description: "Get channel analytics data.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  request: { query: analyticsFiltersSchema },
  responses: {
    200: {
      description: "Channel analytics retrieved",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/internal/analytics/internal/products",
  summary: "Get product analytics",
  description: "Get product analytics data.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  request: { query: analyticsFiltersSchema },
  responses: {
    200: {
      description: "Product analytics retrieved",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/v1/internal/analytics/internal/export",
  summary: "Export analytics",
  description: "Export analytics data in specified format.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: { "application/json": { schema: exportAnalyticsSchema } },
    },
  },
  responses: {
    200: {
      description: "Analytics exported",
      content: { "application/json": { schema: successSchema } },
    },
    400: {
      description: "Invalid request",
      content: { "application/json": { schema: errorSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/internal/analytics/system/global/metrics",
  summary: "Get global metrics",
  description: "Get system-level global analytics metrics.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  request: { query: analyticsFiltersSchema },
  responses: {
    200: {
      description: "Global metrics retrieved",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/internal/analytics/system/global/revenue",
  summary: "Get global revenue",
  description: "Get system-level global revenue analytics.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  request: { query: analyticsFiltersSchema },
  responses: {
    200: {
      description: "Global revenue retrieved",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

// ==================== Internal Blog ====================
registry.registerPath({
  method: "get",
  path: "/api/v1/internal/blog/posts",
  summary: "List blog posts",
  description: "Get paginated list of blog posts (including drafts).",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  responses: {
    200: {
      description: "Blog posts retrieved",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/v1/internal/blog/posts",
  summary: "Create blog post",
  description: "Create a new blog post.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  request: {
    body: { content: { "application/json": { schema: createBlogPostSchema } } },
  },
  responses: {
    201: {
      description: "Blog post created",
      content: { "application/json": { schema: successSchema } },
    },
    400: {
      description: "Invalid request",
      content: { "application/json": { schema: errorSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/internal/blog/posts/{postId}",
  summary: "Get blog post",
  description: "Get a blog post by ID.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "postId",
      in: "path",
      required: true,
      description: "Post ID",
      schema: { type: "string" },
    },
  ],
  responses: {
    200: {
      description: "Blog post retrieved",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Post not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "patch",
  path: "/api/v1/internal/blog/posts/{postId}",
  summary: "Update blog post",
  description: "Update a blog post.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "postId",
      in: "path",
      required: true,
      description: "Post ID",
      schema: { type: "string" },
    },
  ],
  request: {
    body: { content: { "application/json": { schema: updateBlogPostSchema } } },
  },
  responses: {
    200: {
      description: "Blog post updated",
      content: { "application/json": { schema: successSchema } },
    },
    400: {
      description: "Invalid request",
      content: { "application/json": { schema: errorSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Post not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "delete",
  path: "/api/v1/internal/blog/posts/{postId}",
  summary: "Delete blog post",
  description: "Delete a blog post.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "postId",
      in: "path",
      required: true,
      description: "Post ID",
      schema: { type: "string" },
    },
  ],
  responses: {
    200: {
      description: "Blog post deleted",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Post not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/internal/blog/categories",
  summary: "List blog categories",
  description: "Get all blog categories.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  responses: {
    200: {
      description: "Categories retrieved",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/v1/internal/blog/categories",
  summary: "Create blog category",
  description: "Create a new blog category.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: { "application/json": { schema: createBlogCategorySchema } },
    },
  },
  responses: {
    201: {
      description: "Category created",
      content: { "application/json": { schema: successSchema } },
    },
    400: {
      description: "Invalid request",
      content: { "application/json": { schema: errorSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "patch",
  path: "/api/v1/internal/blog/categories/{categoryId}",
  summary: "Update blog category",
  description: "Update a blog category.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "categoryId",
      in: "path",
      required: true,
      description: "Category ID",
      schema: { type: "string" },
    },
  ],
  request: {
    body: {
      content: { "application/json": { schema: updateBlogCategorySchema } },
    },
  },
  responses: {
    200: {
      description: "Category updated",
      content: { "application/json": { schema: successSchema } },
    },
    400: {
      description: "Invalid request",
      content: { "application/json": { schema: errorSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Category not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "delete",
  path: "/api/v1/internal/blog/categories/{categoryId}",
  summary: "Delete blog category",
  description: "Delete a blog category.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "categoryId",
      in: "path",
      required: true,
      description: "Category ID",
      schema: { type: "string" },
    },
  ],
  responses: {
    200: {
      description: "Category deleted",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Category not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/internal/blog/tags",
  summary: "List blog tags",
  description: "Get all blog tags.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  responses: {
    200: {
      description: "Tags retrieved",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/v1/internal/blog/tags",
  summary: "Create blog tag",
  description: "Create a new blog tag.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  request: {
    body: { content: { "application/json": { schema: createBlogTagSchema } } },
  },
  responses: {
    201: {
      description: "Tag created",
      content: { "application/json": { schema: successSchema } },
    },
    400: {
      description: "Invalid request",
      content: { "application/json": { schema: errorSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "delete",
  path: "/api/v1/internal/blog/tags/{tagId}",
  summary: "Delete blog tag",
  description: "Delete a blog tag.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "tagId",
      in: "path",
      required: true,
      description: "Tag ID",
      schema: { type: "string" },
    },
  ],
  responses: {
    200: {
      description: "Tag deleted",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Tag not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/internal/blog/posts/{postId}/comments",
  summary: "List post comments",
  description: "Get comments for a blog post.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "postId",
      in: "path",
      required: true,
      description: "Post ID",
      schema: { type: "string" },
    },
  ],
  responses: {
    200: {
      description: "Comments retrieved",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "patch",
  path: "/api/v1/internal/blog/comments/{commentId}/status",
  summary: "Moderate comment",
  description: "Approve, reject, or mark a comment as spam.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "commentId",
      in: "path",
      required: true,
      description: "Comment ID",
      schema: { type: "string" },
    },
  ],
  request: {
    body: {
      content: { "application/json": { schema: updateCommentStatusSchema } },
    },
  },
  responses: {
    200: {
      description: "Comment status updated",
      content: { "application/json": { schema: successSchema } },
    },
    400: {
      description: "Invalid request",
      content: { "application/json": { schema: errorSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Comment not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "delete",
  path: "/api/v1/internal/blog/comments/{commentId}",
  summary: "Delete comment",
  description: "Delete a blog comment.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "commentId",
      in: "path",
      required: true,
      description: "Comment ID",
      schema: { type: "string" },
    },
  ],
  responses: {
    200: {
      description: "Comment deleted",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Comment not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/internal/blog/newsletter/subscribers",
  summary: "List subscribers",
  description: "Get newsletter subscribers.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  responses: {
    200: {
      description: "Subscribers retrieved",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

// ==================== Internal Contacts ====================
registry.registerPath({
  method: "post",
  path: "/api/v1/internal/contact/org/{slug}/contacts",
  summary: "Create contact",
  description: "Create a new contact entry for an organization.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  request: {
    body: { content: { "application/json": { schema: contactSchema } } },
  },
  responses: {
    201: {
      description: "Contact created",
      content: { "application/json": { schema: successSchema } },
    },
    400: {
      description: "Invalid request",
      content: { "application/json": { schema: errorSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/internal/contact/org/{slug}/contacts",
  summary: "List contacts",
  description: "Get paginated list of contacts for an organization.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  request: { query: contactQuerySchema },
  responses: {
    200: {
      description: "Contacts retrieved",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/internal/contact/org/{slug}/contacts/{contactId}",
  summary: "Get contact",
  description: "Get a specific contact by ID.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
    {
      name: "contactId",
      in: "path",
      required: true,
      description: "Contact ID",
      schema: { type: "string" },
    },
  ],
  responses: {
    200: {
      description: "Contact details",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Contact not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "delete",
  path: "/api/v1/internal/contact/org/{slug}/contacts/{contactId}",
  summary: "Delete contact",
  description: "Delete a contact.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
    {
      name: "contactId",
      in: "path",
      required: true,
      description: "Contact ID",
      schema: { type: "string" },
    },
  ],
  responses: {
    200: {
      description: "Contact deleted",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
    404: {
      description: "Contact not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/internal/contact/org/{slug}/contacts/stats",
  summary: "Get contact statistics",
  description: "Get contact statistics for an organization.",
  tags: ["Internal APIs"],
  security: [{ bearerAuth: [] }],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Organization slug",
      schema: { type: "string", example: "acme-corp" },
    },
  ],
  responses: {
    200: {
      description: "Contact stats retrieved",
      content: { "application/json": { schema: successSchema } },
    },
    401: {
      description: "Authentication required",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

// ==================== Public Products ====================
registry.registerPath({
  method: "get",
  path: "/api/v1/public/products",
  summary: "List products",
  description: "Get paginated list of active products.",
  tags: ["Public APIs"],
  responses: {
    200: {
      description: "Products retrieved",
      content: { "application/json": { schema: successSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/public/products/{productId}",
  summary: "Get product",
  description: "Get a product by ID.",
  tags: ["Public APIs"],
  parameters: [
    {
      name: "productId",
      in: "path",
      required: true,
      description: "Product ID",
      schema: { type: "string" },
    },
  ],
  responses: {
    200: {
      description: "Product details",
      content: { "application/json": { schema: successSchema } },
    },
    404: {
      description: "Product not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

// ==================== Public Blog ====================
registry.registerPath({
  method: "get",
  path: "/api/v1/public/blog/posts",
  summary: "List published posts",
  description: "Get paginated list of published blog posts.",
  tags: ["Public APIs"],
  responses: {
    200: {
      description: "Posts retrieved",
      content: { "application/json": { schema: successSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/public/blog/posts/{slug}",
  summary: "Get post by slug",
  description: "Get a published blog post by its slug.",
  tags: ["Public APIs"],
  parameters: [
    {
      name: "slug",
      in: "path",
      required: true,
      description: "Post slug",
      schema: { type: "string", example: "getting-started" },
    },
  ],
  responses: {
    200: {
      description: "Post retrieved",
      content: { "application/json": { schema: successSchema } },
    },
    404: {
      description: "Post not found",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/v1/public/blog/posts/{postId}/comments",
  summary: "Add comment",
  description: "Add a comment to a blog post.",
  tags: ["Public APIs"],
  parameters: [
    {
      name: "postId",
      in: "path",
      required: true,
      description: "Post ID",
      schema: { type: "string" },
    },
  ],
  request: {
    body: { content: { "application/json": { schema: createCommentSchema } } },
  },
  responses: {
    201: {
      description: "Comment added",
      content: { "application/json": { schema: successSchema } },
    },
    400: {
      description: "Invalid request",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/public/blog/posts/{postId}/comments",
  summary: "List post comments",
  description: "Get approved comments for a blog post.",
  tags: ["Public APIs"],
  parameters: [
    {
      name: "postId",
      in: "path",
      required: true,
      description: "Post ID",
      schema: { type: "string" },
    },
  ],
  responses: {
    200: {
      description: "Comments retrieved",
      content: { "application/json": { schema: successSchema } },
    },
  },
});

registry.registerPath({
  method: "post",
  path: "/api/v1/public/blog/newsletter/subscribe",
  summary: "Subscribe to newsletter",
  description: "Subscribe an email to the newsletter.",
  tags: ["Public APIs"],
  request: {
    body: {
      content: { "application/json": { schema: subscribeNewsletterSchema } },
    },
  },
  responses: {
    201: {
      description: "Subscribed successfully",
      content: { "application/json": { schema: successSchema } },
    },
    400: {
      description: "Invalid request",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/public/blog/newsletter/confirm/{token}",
  summary: "Confirm subscription",
  description: "Confirm newsletter subscription using token.",
  tags: ["Public APIs"],
  parameters: [
    {
      name: "token",
      in: "path",
      required: true,
      description: "Confirmation token",
      schema: { type: "string" },
    },
  ],
  responses: {
    200: {
      description: "Subscription confirmed",
      content: { "application/json": { schema: successSchema } },
    },
    404: {
      description: "Invalid or expired token",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/public/blog/newsletter/unsubscribe/{token}",
  summary: "Unsubscribe from newsletter",
  description: "Unsubscribe an email using token.",
  tags: ["Public APIs"],
  parameters: [
    {
      name: "token",
      in: "path",
      required: true,
      description: "Unsubscribe token",
      schema: { type: "string" },
    },
  ],
  responses: {
    200: {
      description: "Unsubscribed successfully",
      content: { "application/json": { schema: successSchema } },
    },
    404: {
      description: "Invalid or expired token",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

// ==================== Public Contacts ====================
registry.registerPath({
  method: "post",
  path: "/api/v1/public/contact/contacts",
  summary: "Submit contact form",
  description: "Submit a contact form message.",
  tags: ["Public APIs"],
  request: {
    body: { content: { "application/json": { schema: contactSchema } } },
  },
  responses: {
    201: {
      description: "Message sent",
      content: { "application/json": { schema: successSchema } },
    },
    400: {
      description: "Invalid request",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/public/contact/contacts",
  summary: "List contacts",
  description: "Get paginated list of contact form submissions.",
  tags: ["Public APIs"],
  responses: {
    200: {
      description: "Contacts retrieved",
      content: { "application/json": { schema: successSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/api/v1/public/contact/contacts/stats",
  summary: "Get contact stats",
  description: "Get contact form statistics.",
  tags: ["Public APIs"],
  responses: {
    200: {
      description: "Contact stats retrieved",
      content: { "application/json": { schema: successSchema } },
    },
  },
});

// ==================== Health ====================
registry.registerPath({
  method: "get",
  path: "/health",
  summary: "Health check",
  description: "Returns the health status of the API, database, and Redis.",
  tags: ["Health"],
  responses: {
    200: {
      description: "All systems operational",
      content: { "application/json": { schema: successSchema } },
    },
    503: {
      description: "Service degraded",
      content: { "application/json": { schema: errorSchema } },
    },
  },
});

registry.registerPath({
  method: "get",
  path: "/",
  summary: "Root endpoint",
  description: "Returns API version and connection status.",
  tags: ["Health"],
  responses: {
    200: {
      description: "Connected",
      content: { "application/json": { schema: successSchema } },
    },
  },
});

// ==================== Generate OpenAPI Spec ====================
const generator = new OpenApiGeneratorV3(registry.definitions);

export const spec = generator.generateDocument({
  openapi: "3.0.3",
  info: {
    title: "SaaS API Platform",
    version: "1.0.0",
    description:
      "Multi-tenant SaaS API for inventory, sales, CRM, blog, and analytics.\n\n**\u26a0\ufe0f Important:** Swagger UI is for **internal debugging only**.\nThe primary developer documentation is the **Docusaurus developer portal**.\nRefer to the `/docs` directory for the full developer guide.",
    contact: {
      name: "API Support",
      email: "support@saas-platform.com",
    },
    license: {
      name: "Proprietary",
    },
  },
  servers: [
    { url: "https://api.example.com", description: "Production" },
    {
      url: "http://localhost:3000",
      description: "Local Development",
    },
  ],
  tags: [
    {
      name: "System APIs",
      description:
        "SaaS platform operations \u2014 authentication, billing, organizations, audit, notifications",
    },
    {
      name: "Internal APIs",
      description:
        "Tenant business operations \u2014 sales, inventory, warehouse, customers, analytics, blog management. All consume API quota.",
    },
    {
      name: "Public APIs",
      description:
        "Public endpoints \u2014 products, blog, contact forms. Accessed via API Key. Rate limited.",
    },
    {
      name: "Health",
      description: "Health check and root endpoint",
    },
  ],
  security: [{ bearerAuth: [] }],
});
