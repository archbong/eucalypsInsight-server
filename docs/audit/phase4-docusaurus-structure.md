# Phase 4 — Docusaurus File Tree + Content Mapping

**Date:** 2025-07-17  
**Scope:** Proposed Docusaurus documentation portal with 16 markdown files covering the full API surface

---

## Complete File Tree

```
docs/
├── index.md                          # Welcome / Landing Page
├── getting-started.md                 # Quick Start Guide
├── authentication.md                  # Auth (JWT + API Key)
├── rate-limits.md                     # Rate Limiting & Quotas
│
├── api/
│   ├── system/
│   │   ├── auth.md                   # Auth APIs (register/login/refresh/logout)
│   │   ├── organizations.md          # Organization CRUD + members + invites
│   │   ├── billing.md                # Plans, subscriptions, webhooks, payments
│   │   ├── notifications.md          # Notifications, preferences, stats
│   │   ├── audit.md                  # Audit logs
│   │   └── blog-stats.md             # System blog statistics (admin only)
│   │
│   ├── internal/
│   │   ├── inventory.md              # Warehouse, inventory movements, transfers, POs
│   │   ├── sales.md                  # Sales CRUD, payments, stats
│   │   ├── customers.md              # Customer CRUD
│   │   ├── deliveries.md             # Delivery management
│   │   ├── analytics.md              # Dashboard metrics, revenue, exports
│   │   ├── blog.md                   # Blog management (CRUD posts/categories/tags)
│   │   ├── products.md               # Products CRUD + inventory lookup
│   │   ├── contacts.md               # Internal contact management
│   │   └── invoices.md               # Invoice management (internal + public)
│   │
│   └── public/
│       ├── products.md               # Public product catalog
│       ├── blog.md                   # Public blog + comments + newsletter
│       └── contact.md                # Public contact form
│
├── sdk/
│   └── overview.md                   # SDK usage guide (curl examples, Node.js snippet)
│
├── monetization.md                   # API Monetization & Billing Reference
└── errors.md                         # Error Code Reference

**Total: 19 markdown files**

---

## Content Inventory Per File

### 1. `docs/index.md` — Welcome / Landing Page

**Covers:**
- Platform overview (multi-tenant SaaS for inventory, sales, CRM, blog, analytics)
- Base URL: `https://api.example.com/api/v1`
- API namespace breakdown (System / Internal / Public)
- Versioning strategy (v1, future v2)
- Required reading: getting-started, authentication, rate-limits
- Support contact + changelog reference

**Cross-references:** All other docs

---

### 2. `docs/getting-started.md` — Quick Start Guide

**Covers:**
- Prerequisites (Node.js 18+, API key or JWT)
- Step 1: Register an account → `POST /api/v1/system/auth/register`
- Step 2: Create an organization → `POST /api/v1/system/orgs`
- Step 3: Generate API key (admin panel reference)
- Step 4: Make your first API call (curl examples for both auth methods)
- Step 5: Subscribe to a plan → `POST /api/v1/system/billing/{slug}/subscribe`
- Common errors and troubleshooting

**Cross-references:** `authentication.md`, `api/system/auth.md`, `api/system/organizations.md`, `api/system/billing.md`

---

### 3. `docs/authentication.md` — Authentication

**Covers:**
- Two auth methods: JWT Bearer Token (system/internal routes) and API Key (public routes)
- JWT flow: register → login → get tokens → use `Authorization: Bearer <token>` header
- Token refresh → `POST /api/v1/system/auth/refresh`
- Token expiry (access: 15min, refresh: 7 days)
- API key: generate in admin panel → pass as `X-Api-Key` header
- Security best practices (HTTPS, key rotation, short-lived tokens)
- Error codes: 401 Unauthorized, 403 Forbidden

**Cross-references:** `api/system/auth.md`, `getting-started.md`

---

### 4. `docs/rate-limits.md` — Rate Limiting & Quotas

**Covers:**
- Two layers: global rate limiter (express-rate-limit) + API quota middleware
- Public endpoints: 100 requests per 15 min window
- Auth endpoints: 20 requests per 15 min window
- Internal API quota enforcement via `requireApiQuota` middleware
- Per-plan monthly call limits (Starter: 10K, Growth: 100K, Enterprise: unlimited)
- `X-RateLimit-*` response headers contract
- Overage behavior (fail-open in soft mode, 429 in hard mode)
- Rate limit error responses

**Cross-references:** `monetization.md`, `api/system/billing.md`

---

### 5. `docs/api/system/auth.md` — Auth API Reference

**Covers:**
- `POST /api/v1/system/auth/register` — request body (`email`, `password`, `firstName`, `lastName`), response (user + tokens), errors (400, 409)
- `POST /api/v1/system/auth/login` — request body, response, errors (401)
- `POST /api/v1/system/auth/refresh` — request body (`refreshToken`), response (new tokens), errors (401)
- `POST /api/v1/system/auth/logout` — security (bearer), request body, errors (401)
- Schema references: `User`, `Tokens`, `ErrorResponse`

**Routes covered:** 4  
**Cross-references:** `authentication.md`

---

### 6. `docs/api/system/organizations.md` — Organizations API Reference

**Covers:**
- `GET /api/v1/system/orgs` — list user's orgs (bearer auth)
- `POST /api/v1/system/orgs` — create org (`name`, `slug`, `industry`)
- `POST /api/v1/system/orgs/accept-invite` — accept invite (`token`)
- `GET /api/v1/system/orgs/{slug}` — get org details + members
- `DELETE /api/v1/system/orgs/{slug}` — delete org (OWNER only)
- `POST /api/v1/system/orgs/{slug}/invite` — invite member (`email`, `role`)
- `PATCH /api/v1/system/orgs/{slug}/members/{userId}/role` — change role
- `DELETE /api/v1/system/orgs/{slug}/members/{userId}` — remove member
- Schema references: `Organization`, `OrganizationMember`

**Routes covered:** 8  
**Cross-references:** `getting-started.md`

---

### 7. `docs/api/system/billing.md` — Billing API Reference

**Covers:**
- `GET /api/v1/system/billing/plans` — list active plans (no auth)
- `POST /api/v1/system/billing/plans` — create plan (admin)
- `POST /api/v1/system/billing/webhook` — Flutterwave webhook handler (no auth)
- `GET /api/v1/system/billing/verify` — verify payment after redirect
- `POST /api/v1/system/billing/{slug}/subscribe` — init payment & subscribe
- `GET /api/v1/system/billing/{slug}/subscription` — get subscription + plan
- `DELETE /api/v1/system/billing/{slug}/subscription` — cancel (cancels at period end)
- Schema references: `Plan`, `Subscription`, `Invoice`
- Plan tiers table (Starter, Growth, Enterprise)
- Overage rates and billing scenarios

**Routes covered:** 7  
**Cross-references:** `monetization.md`, `rate-limits.md`

---

### 8. `docs/api/system/notifications.md` — Notifications API Reference

**Covers:**
- `GET /api/v1/system/notifications/{slug}` — list notifications
- `POST /api/v1/system/notifications/{slug}` — create notification (OWNER/ADMIN)
- `GET /api/v1/system/notifications/{slug}/{notificationId}` — get single
- `DELETE /api/v1/system/notifications/{slug}/{notificationId}` — delete
- `PATCH /api/v1/system/notifications/{slug}/read` — mark specific as read
- `PATCH /api/v1/system/notifications/{slug}/read-all` — mark all as read
- `PATCH /api/v1/system/notifications/{slug}/archive` — archive notifications
- `DELETE /api/v1/system/notifications/{slug}/archived` — delete archived
- `GET /api/v1/system/notifications/{slug}/preferences` — get preferences
- `PATCH /api/v1/system/notifications/{slug}/preferences` — update preferences
- `GET /api/v1/system/notifications/{slug}/stats` — notification statistics
- `GET /api/v1/system/notifications/{slug}/unread-count` — unread badge count
- Schema references: `Notification`, `NotificationPreference`

**Routes covered:** 12  
**Cross-references:** None (standalone module)

---

### 9. `docs/api/system/audit.md` — Audit API Reference

**Covers:**
- `GET /api/v1/system/audit/{slug}/logs` — paginated audit log query with filters (`action`, `entity`, `userId`, `startDate`, `endDate`, `page`, `limit`)
- `GET /api/v1/system/audit/{slug}/logs/{id}` — single audit log detail
- Schema references: `AuditLog`, `PaginatedResponse<AuditLog>`
- Available audit actions (CREATED, UPDATED, DELETED, INVITED, REMOVED, LOGIN, LOGOUT, PASSWORD_CHANGED, SUBSCRIPTION_CHANGED)
- Retention policy reference

**Routes covered:** 2  
**Cross-references:** None

---

### 10. `docs/api/internal/inventory.md` — Inventory API Reference

**Covers:**
- Warehouse CRUD: `POST|GET|PUT /api/v1/internal/warehouse/{slug}`
- Warehouse stats: `GET /api/v1/internal/warehouse/{slug}/stats`
- Stock movements: `POST /api/v1/internal/inventory/{slug}/movement`
- Stock transfers: `POST .../transfer`, `PATCH .../transfer/{transferId}`
- Purchase orders: `POST .../purchase-orders`, `PATCH .../purchase-orders/{poId}`
- All require JWT auth + feature gate + quota
- Schema references: `Warehouse`, `InventoryMovement`, `StockTransfer`, `PurchaseOrder`
- Inventory movement types (PURCHASE_RECEIPT, STOCK_IN, STOCK_OUT, TRANSFER, ADJUSTMENT, RETURN)

**Routes covered:** 9 (4 warehouse + 5 inventory)  
**Cross-references:** `rate-limits.md` (quota enforcement)

---

### 11. `docs/api/internal/sales.md` — Sales API Reference

**Covers:**
- `GET /api/v1/internal/sales/{slug}` — list sales
- `POST /api/v1/internal/sales/{slug}` — create sale
- `GET /api/v1/internal/sales/{slug}/{saleId}` — get single sale
- `PATCH /api/v1/internal/sales/{slug}/{saleId}/status` — update status
- `PATCH /api/v1/internal/sales/{slug}/{saleId}/payment` — update payment
- `DELETE /api/v1/internal/sales/{slug}/{saleId}` — cancel sale
- `GET /api/v1/internal/sales/{slug}/stats` — sales statistics
- Schema references: `Sale`, `SaleItem`, `SaleInvoice`
- Sale statuses (PENDING, COMPLETED, CANCELLED, REFUNDED)
- Payment methods and statuses

**Routes covered:** 7  
**Cross-references:** `customers.md`, `deliveries.md`

---

### 12. `docs/api/internal/customers.md` — Customers API Reference

**Covers:**
- `GET /api/v1/internal/customers/{slug}` — list customers
- `GET /api/v1/internal/customers/{slug}/stats` — customer stats
- `POST /api/v1/internal/customers/{slug}` — create customer
- `PATCH /api/v1/internal/customers/{slug}/{customerId}` — update
- `DELETE /api/v1/internal/customers/{slug}/{customerId}` — delete
- Customer types (WALK_IN, REGISTERED)
- Schema references: `Customer`

**Routes covered:** 5  
**Cross-references:** `sales.md`

---

### 13. `docs/api/internal/analytics.md` — Analytics API Reference

**Covers:**
- Public analytics (API key): metrics, revenue, customer acquisition
- Internal analytics (JWT): metrics, revenue, customers (acquisition + top), inventory, channels, products, export
- System analytics (SYSTEM_ADMIN): global metrics, global revenue
- `POST .../export` — export job creation (OWNER/ADMIN)
- Schema references: `ExportJob`
- All analytics routes are feature-gated under `analytics` feature flag

**Routes covered:** 13  
**Cross-references:** `rate-limits.md`

---

### 14. `docs/api/internal/blog.md` — Internal Blog API Reference

**Covers:**
- Posts CRUD: `GET|POST .../blog/posts`, `PATCH|DELETE .../blog/posts/{postId}`
- Categories CRUD: `GET|POST .../blog/categories`, `PATCH|DELETE .../categories/{categoryId}`
- Tags CRUD: `GET|POST .../blog/tags`, `DELETE .../tags/{tagId}`
- Comments moderation: `GET .../posts/{postId}/comments`, `PATCH .../comments/{commentId}/status`, `DELETE .../comments/{commentId}`
- Newsletter subscribers: `GET .../newsletter/subscribers`
- Schema references: `BlogPost`, `BlogCategory`, `BlogTag`, `BlogComment`, `NewsletterSubscriber`
- Post statuses (DRAFT, PUBLISHED, ARCHIVED)
- Comment statuses (PENDING, APPROVED, REJECTED)

**Routes covered:** 16  
**Cross-references:** `api/public/blog.md`

---

### 15. `docs/api/public/blog.md` — Public Blog API Reference

**Covers:**
- `GET /api/v1/public/blog/posts` — published posts (API key)
- `GET /api/v1/public/blog/posts/{slug}` — single post
- `POST /api/v1/public/blog/posts/{postId}/comments` — submit comment
- `GET /api/v1/public/blog/posts/{postId}/comments` — get comments
- `POST /api/v1/public/blog/newsletter/subscribe` — subscribe
- `GET /api/v1/public/blog/newsletter/confirm/{token}` — confirm
- `GET /api/v1/public/blog/newsletter/unsubscribe/{token}` — unsubscribe
- Schema references: `BlogPost` (limited fields), `BlogComment`

**Routes covered:** 7  
**Cross-references:** `api/internal/blog.md`

---

### 16. `docs/sdk/overview.md` — SDK & Examples

**Covers:**
- Authentication setup (both methods)
- Base URL configuration
- Pagination handling (page, limit, hasNext, hasPrev)
- Error handling pattern
- Rate limit header parsing
- curl examples for every major endpoint
- Node.js/TypeScript snippet examples
- Webhook signature verification

**Cross-references:** All API docs

---

### 17. `docs/api/system/blog-stats.md` — System Blog Statistics

**Covers:**
- `GET /api/v1/system/blog/stats` — platform-level blog analytics (SYSTEM_ADMIN only)
- Total posts, total comments, total subscribers
- Schema: `{ totalPosts, totalComments, totalSubscribers, postsByStatus, commentsByStatus }`
- Requires `Bearer` auth with `SYSTEM_ADMIN` role

**Routes covered:** 1
**Cross-references:** `api/internal/blog.md`

---

### 18. `docs/api/internal/invoices.md` — Invoice Management

**Covers:**
- Public invoice routes (authenticated):
  - `GET /api/v1/public/invoice/{slug}` — list invoices
  - `GET /api/v1/public/invoice/{slug}/{invoiceId}` — get single invoice
  - `GET /api/v1/public/invoice/{slug}/stats` — invoice statistics
- Internal invoice route:
  - `PATCH /api/v1/internal/invoice/{slug}/{invoiceId}` — update invoice (OWNER/ADMIN)
- Schema references: `Invoice`, `SaleInvoice`, `PaginatedResponse<Invoice>`
- **Note:** Invoice module is defined but currently NOT mounted in the v1 router. Routes are ready for activation.

**Routes covered:** 4 (but unmounted)
**Cross-references:** `api/internal/sales.md`

---

### 19. `docs/errors.md` — Error Code Reference

**Covers:**
- Error response envelope: `{ success: false, message: string, error?: string, details?: any }`
- Validation errors: 400 with `ValidationErrorResponse` schema
- Authentication errors: 401 (missing token, invalid token, expired token)
- Authorization errors: 403 (insufficient role, not a member)
- Not found errors: 404 (organization, resource, etc.)
- Conflict errors: 409 (duplicate email, duplicate slug)
- Rate limit errors: 429 (global rate limit, API quota exceeded)
- Payment required errors: 402 (subscription unpaid)
- Server errors: 500 (internal server error with request tracing)
- Error code table with all possible error codes, HTTP statuses, and recovery steps
- Rate limit header parsing in error scenarios

**Cross-references:** `authentication.md`, `rate-limits.md`, `monetization.md`, all API reference docs

---

### Cross-Reference Mapping

### Which Routes Map to Which Docs

| Doc File | Routes Covered | Route Count |
|---|---|---|
| `api/system/auth.md` | System auth routes (register, login, refresh, logout) | 4 |
| `api/system/organizations.md` | System org routes (CRUD, members, invites) | 8 |
| `api/system/billing.md` | System billing routes (plans, webhook, subscribe, subscription) | 7 |
| `api/system/notifications.md` | All notification routes (CRUD, preferences, stats) | 12 |
| `api/system/audit.md` | Audit log routes | 2 |
| `api/system/blog-stats.md` | System blog stats route | 1 |
| `api/internal/inventory.md` | Warehouse + inventory routes | 9 |
| `api/internal/sales.md` | Sale routes (CRUD, status, payment, stats) | 7 |
| `api/internal/customers.md` | Customer CRUD + stats | 5 |
| `api/internal/deliveries.md` | Delivery update route | 1 |
| `api/internal/analytics.md` | All analytics routes (public, internal, system) | 13 |
| `api/internal/blog.md` | Internal blog management routes | 16 |
| `api/internal/products.md` | Internal product CRUD + inventory lookup | 7 |
| `api/internal/contacts.md` | Internal contact management routes | 5 |
| `api/internal/invoices.md` | Invoice CRUD (internal + public) | 4 |
| `api/public/products.md` | Public product listing | 2 |
| `api/public/blog.md` | Public blog + comments + newsletter | 7 |
| `api/public/contact.md` | Public contact form | 3 |
| `getting-started.md` | Auth + org + subscribe (tutorial flow) | 3 (tutorial) |
| `authentication.md` | Auth conceptual + best practices | 4 (reference) |
| `rate-limits.md` | Rate limiting + quota concepts | All routes (headers) |
| `monetization.md` | Billing concepts + scenarios | Billing routes |
| `errors.md` | Error code reference | All routes (error codes) |

### Module-to-Doc Dependency Graph

```
getting-started.md
  ├── authentication.md
  ├── api/system/auth.md
  ├── api/system/organizations.md
  └── api/system/billing.md

monetization.md
  ├── api/system/billing.md
  ├── rate-limits.md
  └── errors.md

api/internal/*
  ├── rate-limits.md (quota enforcement applies to all internal routes)
  └── errors.md (quota exceeded + payment required errors)

api/public/*
  └── authentication.md (API key usage)

errors.md
  ├── authentication.md (auth error codes)
  ├── rate-limits.md (rate limit error codes)
  └── monetization.md (billing error codes)
```

---

## Navigation Hierarchy

```
📁 Docs Portal
├── 🏠 Welcome (index.md)
├── 🚀 Getting Started (getting-started.md)
├── 🔐 Authentication (authentication.md)
├── ⚡ Rate Limits & Quotas (rate-limits.md)
│
├── 📂 System APIs
│   ├── 🔑 Auth (api/system/auth.md)
│   ├── 🏢 Organizations (api/system/organizations.md)
│   ├── 💳 Billing (api/system/billing.md)
│   ├── 🔔 Notifications (api/system/notifications.md)
│   ├── 📋 Audit (api/system/audit.md)
│   └── 📊 Blog Stats (api/system/blog-stats.md)
│
├── 📂 Internal APIs
│   ├── 📦 Inventory & Warehouse (api/internal/inventory.md)
│   ├── 🛒 Sales (api/internal/sales.md)
│   ├── 👥 Customers (api/internal/customers.md)
│   ├── 🚚 Deliveries (api/internal/deliveries.md)
│   ├── 📊 Analytics (api/internal/analytics.md)
│   ├── ✍️ Blog Management (api/internal/blog.md)
│   ├── 🏷️ Products (api/internal/products.md)
│   ├── 📞 Contacts (api/internal/contacts.md)
│   └── 🧾 Invoices (api/internal/invoices.md)
│
├── 📂 Public APIs
│   ├── 🏷️ Products (api/public/products.md)
│   ├── ✍️ Blog (api/public/blog.md)
│   └── 📞 Contact (api/public/contact.md)
│
├── 📚 SDK & Examples (sdk/overview.md)
├── 💰 Monetization (monetization.md)
└── ❌ Error Codes (errors.md)

### Sidebar Category Ordering

1. **Getting Started** (index, getting-started, authentication, rate-limits)
2. **System APIs** (auth, organizations, billing, notifications, audit, blog-stats)
3. **Internal APIs** (inventory, sales, customers, deliveries, analytics, blog, products, contacts, invoices)
4. **Public APIs** (products, blog, contact)
5. **Reference** (sdk, monetization, errors)

This ordering follows the developer journey: learn the platform → authenticate → manage the org → configure billing → use business features.

---

## Key Design Decisions

1. **Inventory and warehouse are combined** into one doc because warehouse is the container for inventory — separating them would create circular references.
2. **Internal and public blog are separate docs** because they serve different audiences (admin vs end-user) with different auth methods and route prefixes.
3. **Monetization is a standalone doc** rather than part of billing API reference because it covers business concepts (pricing, overage calculations, billing scenarios) that are not API routes.
4. **Rate limits doc covers both** the global express-rate-limit layer (applied in `app.ts`) and the per-plan quota middleware (`requireApiQuota` applied in `v1/index.ts`).
5. **Health check endpoints** are documented within `getting-started.md` as a first-step verification rather than their own doc.
6. **Error codes have their own doc** because errors are cross-cutting — the same error types (QUOTA_EXCEEDED, VALIDATION_ERROR, etc.) appear across multiple route categories.
7. **Invoice module** is documented even though it's not currently mounted in the v1 router — the routes are defined and ready to be connected.
8. **System blog stats** is a separate doc from internal/public blog because it requires SYSTEM_ADMIN role and only has one endpoint.
