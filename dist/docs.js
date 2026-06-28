"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.spec = void 0;
const zod_to_openapi_1 = require("@asteasolutions/zod-to-openapi");
const zod_1 = require("zod");
const zod_to_openapi_2 = require("@asteasolutions/zod-to-openapi");
const auth_validator_1 = require("@v1/system/auth/auth.validator");
const billing_validator_1 = require("@v1/system/billing/billing.validator");
const org_validator_1 = require("@v1/system/org/org.validator");
const blog_validator_1 = require("@v1/public/blog/blog.validator");
const inventory_validator_1 = require("@v1/internal/inventory/inventory.validator");
const warehouse_validator_1 = require("@v1/internal/warehouse/warehouse.validator");
const notification_validator_1 = require("@v1/system/notification/notification.validator");
const customer_validator_1 = require("@v1/internal/customer/customer.validator");
const sale_validator_1 = require("@v1/internal/sale/sale.validator");
const delivery_validator_1 = require("@v1/internal/delivery/delivery.validator");
const analytics_validator_1 = require("@v1/internal/analytics/analytics.validator");
const contact_validator_1 = require("@v1/public/contact/contact.validator");
(0, zod_to_openapi_2.extendZodWithOpenApi)(zod_1.z);
const registry = new zod_to_openapi_1.OpenAPIRegistry();
// ==================== Common Schemas ====================
const errorSchema = registry.register("Error", zod_1.z.object({
    error: zod_1.z.string().openapi({ example: "Invalid request" }),
    message: zod_1.z.string().openapi({ example: "The provided data is invalid" }),
    details: zod_1.z
        .any()
        .optional()
        .openapi({ example: { field: "email", issue: "Already taken" } }),
}));
const successSchema = registry.register("Success", zod_1.z.object({
    success: zod_1.z.boolean().openapi({ example: true }),
    message: zod_1.z
        .string()
        .openapi({ example: "Operation completed successfully" }),
    data: zod_1.z.any().optional(),
}));
const paginatedResponseSchema = (itemSchema) => zod_1.z.object({
    items: zod_1.z.array(itemSchema),
    total: zod_1.z.number().openapi({ example: 100 }),
    page: zod_1.z.number().openapi({ example: 1 }),
    limit: zod_1.z.number().openapi({ example: 20 }),
    hasNext: zod_1.z.boolean().openapi({ example: true }),
    hasPrev: zod_1.z.boolean().openapi({ example: false }),
});
const notificationSchema = registry.register("Notification", zod_1.z.object({
    id: zod_1.z.string(),
    type: zod_1.z.string(),
    title: zod_1.z.string(),
    message: zod_1.z.string(),
    data: zod_1.z.any().optional(),
    priority: zod_1.z.string(),
    actionUrl: zod_1.z.string().optional(),
    actionLabel: zod_1.z.string().optional(),
    isRead: zod_1.z.boolean(),
    isArchived: zod_1.z.boolean(),
    readAt: zod_1.z.string().datetime().optional(),
    archivedAt: zod_1.z.string().datetime().optional(),
    createdAt: zod_1.z.string().datetime(),
    expiresAt: zod_1.z.string().datetime().optional(),
}));
const notificationPreferencesSchemaRegistered = registry.register("NotificationPreferences", notification_validator_1.notificationPreferencesSchema);
const customerSchema = registry.register("Customer", zod_1.z.object({
    id: zod_1.z.string(),
    type: zod_1.z.string(),
    firstName: zod_1.z.string(),
    lastName: zod_1.z.string().optional(),
    email: zod_1.z.string().optional(),
    phone: zod_1.z.string().optional(),
    address: zod_1.z.string().optional(),
    city: zod_1.z.string().optional(),
    state: zod_1.z.string().optional(),
    notes: zod_1.z.string().optional(),
    totalPurchases: zod_1.z.number().optional(),
    totalSpent: zod_1.z.number().optional(),
    createdAt: zod_1.z.string().datetime(),
    updatedAt: zod_1.z.string().datetime(),
}));
const saleSchema = registry.register("Sale", zod_1.z.object({
    id: zod_1.z.string(),
    invoiceNumber: zod_1.z.string(),
    customerId: zod_1.z.string().optional(),
    customerName: zod_1.z.string().optional(),
    items: zod_1.z.any(),
    subtotal: zod_1.z.number(),
    discount: zod_1.z.number(),
    tax: zod_1.z.number(),
    total: zod_1.z.number(),
    amountPaid: zod_1.z.number(),
    balance: zod_1.z.number(),
    paymentMethod: zod_1.z.string(),
    status: zod_1.z.string(),
    paymentStatus: zod_1.z.string(),
    notes: zod_1.z.string().optional(),
    createdAt: zod_1.z.string().datetime(),
    updatedAt: zod_1.z.string().datetime(),
}));
const deliverySchema = registry.register("Delivery", zod_1.z.object({
    id: zod_1.z.string(),
    saleId: zod_1.z.string(),
    status: zod_1.z.string(),
    trackingNumber: zod_1.z.string().optional(),
    deliveryAddress: zod_1.z.string(),
    city: zod_1.z.string().optional(),
    state: zod_1.z.string().optional(),
    deliveryFee: zod_1.z.number(),
    estimatedAt: zod_1.z.string().datetime().optional(),
    dispatchedAt: zod_1.z.string().datetime().optional(),
    deliveredAt: zod_1.z.string().datetime().optional(),
    notes: zod_1.z.string().optional(),
    assignedToId: zod_1.z.string().optional(),
    createdAt: zod_1.z.string().datetime(),
    updatedAt: zod_1.z.string().datetime(),
}));
const analyticsResultSchema = registry.register("AnalyticsResult", zod_1.z.object({
    labels: zod_1.z.array(zod_1.z.string()),
    datasets: zod_1.z.array(zod_1.z.object({
        label: zod_1.z.string(),
        data: zod_1.z.array(zod_1.z.number()),
    })),
    summary: zod_1.z.record(zod_1.z.string(), zod_1.z.any()).optional(),
}));
const blogPostSchema = registry.register("BlogPost", zod_1.z.object({
    id: zod_1.z.string(),
    title: zod_1.z.string(),
    slug: zod_1.z.string(),
    excerpt: zod_1.z.string().optional(),
    content: zod_1.z.string(),
    coverImage: zod_1.z.string().optional(),
    status: zod_1.z.string(),
    isFeatured: zod_1.z.boolean(),
    isPinned: zod_1.z.boolean(),
    isInternal: zod_1.z.boolean(),
    authorId: zod_1.z.string(),
    authorName: zod_1.z.string().optional(),
    categoryId: zod_1.z.string().optional(),
    categoryName: zod_1.z.string().optional(),
    tags: zod_1.z.any().optional(),
    metaTitle: zod_1.z.string().optional(),
    metaDescription: zod_1.z.string().optional(),
    metaKeywords: zod_1.z.string().optional(),
    viewCount: zod_1.z.number().optional(),
    createdAt: zod_1.z.string().datetime(),
    updatedAt: zod_1.z.string().datetime(),
    publishedAt: zod_1.z.string().datetime().optional(),
}));
const blogCategorySchema = registry.register("BlogCategory", zod_1.z.object({
    id: zod_1.z.string(),
    name: zod_1.z.string(),
    slug: zod_1.z.string(),
    description: zod_1.z.string().optional(),
    postCount: zod_1.z.number().optional(),
    createdAt: zod_1.z.string().datetime(),
    updatedAt: zod_1.z.string().datetime(),
}));
const blogTagSchema = registry.register("BlogTag", zod_1.z.object({
    id: zod_1.z.string(),
    name: zod_1.z.string(),
    slug: zod_1.z.string(),
    postCount: zod_1.z.number().optional(),
    createdAt: zod_1.z.string().datetime(),
}));
const blogCommentSchema = registry.register("BlogComment", zod_1.z.object({
    id: zod_1.z.string(),
    content: zod_1.z.string(),
    postId: zod_1.z.string(),
    userId: zod_1.z.string().optional(),
    guestName: zod_1.z.string().optional(),
    guestEmail: zod_1.z.string().optional(),
    parentId: zod_1.z.string().optional(),
    status: zod_1.z.string(),
    createdAt: zod_1.z.string().datetime(),
}));
const subscriberSchema = registry.register("Subscriber", zod_1.z.object({
    id: zod_1.z.string(),
    email: zod_1.z.string(),
    firstName: zod_1.z.string().optional(),
    isConfirmed: zod_1.z.boolean(),
    confirmedAt: zod_1.z.string().datetime().optional(),
    createdAt: zod_1.z.string().datetime(),
}));
const internalContactSchema = registry.register("InternalContact", zod_1.z.object({
    id: zod_1.z.string(),
    name: zod_1.z.string(),
    email: zod_1.z.string(),
    subject: zod_1.z.string(),
    message: zod_1.z.string(),
    isRead: zod_1.z.boolean(),
    createdAt: zod_1.z.string().datetime(),
    updatedAt: zod_1.z.string().datetime(),
}));
const publicProductSchema = registry.register("PublicProduct", zod_1.z.object({
    id: zod_1.z.string(),
    name: zod_1.z.string(),
    description: zod_1.z.string().optional(),
    sku: zod_1.z.string().optional(),
    unit: zod_1.z.string(),
    sellingPrice: zod_1.z.number(),
    categoryId: zod_1.z.string().optional(),
    categoryName: zod_1.z.string().optional(),
    images: zod_1.z.any().optional(),
    variants: zod_1.z.any().optional(),
    isActive: zod_1.z.boolean(),
    createdAt: zod_1.z.string().datetime(),
    updatedAt: zod_1.z.string().datetime(),
}));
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
                    schema: auth_validator_1.registerSchema,
                },
            },
        },
    },
    responses: {
        201: {
            description: "User created successfully",
            content: {
                "application/json": {
                    schema: zod_1.z.object({
                        user: zod_1.z.object({
                            id: zod_1.z.string(),
                            email: zod_1.z.string(),
                            firstName: zod_1.z.string(),
                            lastName: zod_1.z.string(),
                        }),
                        tokens: zod_1.z.object({
                            accessToken: zod_1.z.string(),
                            refreshToken: zod_1.z.string(),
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
                    schema: auth_validator_1.loginSchema,
                },
            },
        },
    },
    responses: {
        200: {
            description: "Login successful",
            content: {
                "application/json": {
                    schema: zod_1.z.object({
                        user: zod_1.z.object({
                            id: zod_1.z.string(),
                            email: zod_1.z.string(),
                            firstName: zod_1.z.string(),
                            lastName: zod_1.z.string(),
                        }),
                        tokens: zod_1.z.object({
                            accessToken: zod_1.z.string(),
                            refreshToken: zod_1.z.string(),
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
                    schema: auth_validator_1.refreshTokenSchema,
                },
            },
        },
    },
    responses: {
        200: {
            description: "Token refreshed successfully",
            content: {
                "application/json": {
                    schema: zod_1.z.object({
                        accessToken: zod_1.z.string(),
                        refreshToken: zod_1.z.string(),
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
const orgSchema = registry.register("Organization", zod_1.z.object({
    id: zod_1.z.string(),
    name: zod_1.z.string(),
    slug: zod_1.z.string(),
    logo: zod_1.z.string().optional(),
    createdAt: zod_1.z.string().datetime(),
    updatedAt: zod_1.z.string().datetime(),
}));
const orgMemberSchema = registry.register("OrganizationMember", zod_1.z.object({
    id: zod_1.z.string(),
    userId: zod_1.z.string(),
    email: zod_1.z.string(),
    firstName: zod_1.z.string(),
    lastName: zod_1.z.string(),
    role: zod_1.z.enum(["OWNER", "ADMIN", "MEMBER"]),
    joinedAt: zod_1.z.string().datetime(),
}));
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
                    schema: zod_1.z.object({
                        organizations: zod_1.z.array(orgSchema),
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
                    schema: org_validator_1.createOrgSchema,
                },
            },
        },
    },
    responses: {
        201: {
            description: "Organization created successfully",
            content: {
                "application/json": {
                    schema: zod_1.z.object({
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
                    schema: org_validator_1.acceptInviteSchema,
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
                    schema: zod_1.z.object({
                        organization: orgSchema,
                        members: zod_1.z.array(orgMemberSchema),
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
    description: "Delete an organization and all associated data (OWNER role required). This action is irreversible.",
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
    description: "Invite a new member to the organization (OWNER/ADMIN role required)",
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
                    schema: org_validator_1.inviteMemberSchema,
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
    description: "Update a member's role in the organization (OWNER role required)",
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
                    schema: org_validator_1.updateMemberRoleSchema,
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
    description: "Remove a member from the organization (OWNER/ADMIN role required)",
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
const planSchema = registry.register("Plan", zod_1.z.object({
    id: zod_1.z.string(),
    name: zod_1.z.string(),
    description: zod_1.z.string().optional(),
    monthlyPriceInCents: zod_1.z.number(),
    yearlyPriceInCents: zod_1.z.number(),
    maxMembers: zod_1.z.number(),
    maxProjects: zod_1.z.number(),
    features: zod_1.z.array(zod_1.z.string()),
    isActive: zod_1.z.boolean(),
    createdAt: zod_1.z.string().datetime(),
    updatedAt: zod_1.z.string().datetime(),
}));
const subscriptionSchema = registry.register("Subscription", zod_1.z.object({
    id: zod_1.z.string(),
    planId: zod_1.z.string(),
    organizationId: zod_1.z.string(),
    status: zod_1.z.enum(["ACTIVE", "PAST_DUE", "CANCELED", "EXPIRED", "TRIALING"]),
    billingInterval: zod_1.z.enum(["MONTHLY", "YEARLY"]),
    currentPeriodStart: zod_1.z.string().datetime(),
    currentPeriodEnd: zod_1.z.string().datetime(),
    cancelAtPeriodEnd: zod_1.z.boolean(),
    createdAt: zod_1.z.string().datetime(),
    updatedAt: zod_1.z.string().datetime(),
}));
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
                    schema: zod_1.z.object({
                        plans: zod_1.z.array(planSchema),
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
                    schema: billing_validator_1.createPlanSchema,
                },
            },
        },
    },
    responses: {
        201: {
            description: "Plan created successfully",
            content: {
                "application/json": {
                    schema: zod_1.z.object({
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
    description: "Handle incoming webhook events from the payment provider (Flutterwave). No authentication required.",
    tags: ["System APIs"],
    request: {
        body: {
            content: {
                "application/json": {
                    schema: zod_1.z.object({}),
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
    description: "Verify a payment transaction after redirect from the payment gateway",
    tags: ["System APIs"],
    request: {
        query: billing_validator_1.verifyPaymentSchema,
    },
    responses: {
        200: {
            description: "Payment verified successfully",
            content: {
                "application/json": {
                    schema: zod_1.z.object({
                        success: zod_1.z.boolean(),
                        message: zod_1.z.string(),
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
    description: "Initialize payment and subscribe organization to a plan (OWNER role required)",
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
                    schema: billing_validator_1.initializePaymentSchema,
                },
            },
        },
    },
    responses: {
        200: {
            description: "Payment initialized successfully",
            content: {
                "application/json": {
                    schema: zod_1.z.object({
                        paymentUrl: zod_1.z.string(),
                        reference: zod_1.z.string(),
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
    description: "Get the current subscription details for an organization (OWNER/ADMIN role required)",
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
                    schema: zod_1.z.object({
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
    description: "Cancel the organization subscription (OWNER role required). Subscription will remain active until period end.",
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
const auditLogSchema = registry.register("AuditLog", zod_1.z.object({
    id: zod_1.z.string(),
    action: zod_1.z.string(),
    entity: zod_1.z.string(),
    entityId: zod_1.z.string(),
    userId: zod_1.z.string(),
    userEmail: zod_1.z.string(),
    oldData: zod_1.z.any().optional(),
    newData: zod_1.z.any().optional(),
    ipAddress: zod_1.z.string().optional(),
    userAgent: zod_1.z.string().optional(),
    createdAt: zod_1.z.string().datetime(),
}));
registry.registerPath({
    method: "get",
    path: "/api/v1/system/audit/{slug}/logs",
    summary: "Get audit logs",
    description: "Get paginated audit logs for an organization (OWNER/ADMIN role required)",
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
    description: "Get details of a specific audit log entry (OWNER/ADMIN role required)",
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
    request: { query: notification_validator_1.notificationQuerySchema },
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
            content: { "application/json": { schema: notification_validator_1.createNotificationSchema } },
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
        body: { content: { "application/json": { schema: notification_validator_1.markAsReadSchema } } },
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
            content: { "application/json": { schema: notification_validator_1.archiveNotificationsSchema } },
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
            content: { "application/json": { schema: notification_validator_1.updatePreferencesSchema } },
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
    description: "Get platform-level blog statistics. Requires SYSTEM_ADMIN role.",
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
            content: { "application/json": { schema: warehouse_validator_1.createWarehouseSchema } },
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
            content: { "application/json": { schema: warehouse_validator_1.updateWarehouseSchema } },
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
            content: { "application/json": { schema: inventory_validator_1.stockMovementSchema } },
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
            content: { "application/json": { schema: inventory_validator_1.stockTransferSchema } },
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
            content: { "application/json": { schema: inventory_validator_1.createPurchaseOrderSchema } },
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
            content: { "application/json": { schema: inventory_validator_1.receivePurchaseOrderSchema } },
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
    request: { query: customer_validator_1.customerQuerySchema },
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
        body: { content: { "application/json": { schema: customer_validator_1.createCustomerSchema } } },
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
        body: { content: { "application/json": { schema: customer_validator_1.updateCustomerSchema } } },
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
    request: { query: sale_validator_1.saleQuerySchema },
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
        body: { content: { "application/json": { schema: sale_validator_1.createSaleSchema } } },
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
            content: { "application/json": { schema: sale_validator_1.updateSaleStatusSchema } },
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
        body: { content: { "application/json": { schema: sale_validator_1.updatePaymentSchema } } },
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
        body: { content: { "application/json": { schema: delivery_validator_1.updateDeliverySchema } } },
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
    request: { query: analytics_validator_1.analyticsFiltersSchema },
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
    request: { query: analytics_validator_1.analyticsFiltersSchema },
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
    request: { query: analytics_validator_1.analyticsFiltersSchema },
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
    request: { query: analytics_validator_1.analyticsFiltersSchema },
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
    request: { query: analytics_validator_1.analyticsFiltersSchema },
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
    request: { query: analytics_validator_1.analyticsFiltersSchema },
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
    request: { query: analytics_validator_1.analyticsFiltersSchema },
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
    request: { query: analytics_validator_1.analyticsFiltersSchema },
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
    request: { query: analytics_validator_1.analyticsFiltersSchema },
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
    request: { query: analytics_validator_1.analyticsFiltersSchema },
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
            content: { "application/json": { schema: analytics_validator_1.exportAnalyticsSchema } },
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
    request: { query: analytics_validator_1.analyticsFiltersSchema },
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
    request: { query: analytics_validator_1.analyticsFiltersSchema },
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
        body: { content: { "application/json": { schema: blog_validator_1.createBlogPostSchema } } },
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
        body: { content: { "application/json": { schema: blog_validator_1.updateBlogPostSchema } } },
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
            content: { "application/json": { schema: blog_validator_1.createBlogCategorySchema } },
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
            content: { "application/json": { schema: blog_validator_1.updateBlogCategorySchema } },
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
        body: { content: { "application/json": { schema: blog_validator_1.createBlogTagSchema } } },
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
            content: { "application/json": { schema: blog_validator_1.updateCommentStatusSchema } },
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
        body: { content: { "application/json": { schema: contact_validator_1.contactSchema } } },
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
    request: { query: contact_validator_1.contactQuerySchema },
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
        body: { content: { "application/json": { schema: blog_validator_1.createCommentSchema } } },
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
            content: { "application/json": { schema: blog_validator_1.subscribeNewsletterSchema } },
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
        body: { content: { "application/json": { schema: contact_validator_1.contactSchema } } },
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
const generator = new zod_to_openapi_1.OpenApiGeneratorV3(registry.definitions);
exports.spec = generator.generateDocument({
    openapi: "3.0.3",
    info: {
        title: "SaaS API Platform",
        version: "1.0.0",
        description: "Multi-tenant SaaS API for inventory, sales, CRM, blog, and analytics.\n\n**\u26a0\ufe0f Important:** Swagger UI is for **internal debugging only**.\nThe primary developer documentation is the **Docusaurus developer portal**.\nRefer to the `/docs` directory for the full developer guide.",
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
            description: "SaaS platform operations \u2014 authentication, billing, organizations, audit, notifications",
        },
        {
            name: "Internal APIs",
            description: "Tenant business operations \u2014 sales, inventory, warehouse, customers, analytics, blog management. All consume API quota.",
        },
        {
            name: "Public APIs",
            description: "Public endpoints \u2014 products, blog, contact forms. Accessed via API Key. Rate limited.",
        },
        {
            name: "Health",
            description: "Health check and root endpoint",
        },
    ],
    security: [{ bearerAuth: [] }],
});
