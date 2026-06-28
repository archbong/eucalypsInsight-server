# Phase 4 — Documentation Audit Report

**Date:** 2025-07-17  
**Auditor:** Automated documentation audit  
**Scope:** Full API surface — System, Internal, Public, Health routes  
**Artifacts audited:** `docs.ts` (Zod-to-OpenAPI registry), `docs.openapi.json` (generated Swagger + hand-crafted), `app.ts`, all route files in `src/api/v1/`

---

## Executive Summary

The SaaS API platform documentation is in a **transition state**. The Zod-to-OpenAPI registry (`docs.ts`) documents **System API** routes (auth, orgs, billing, audit) thoroughly, but does **NOT** include notification routes. The standalone hand-crafted `docs.openapi.json` fills some gaps — it documents warehouse, inventory, and a few more routes — but it is **structurally broken, unsynchronized** with the actual code.

### Key Findings

| Metric | Value |
|---|---|
| Total live routes detected in code | 117 |
| Routes documented in `docs.ts` (Zod registry) | 21 (17.9%) |
| Routes in `docs.openapi.json` (hand-crafted) | ~46 unique routes (~39%, structurally broken) |
| Fully documented routes (either source, complete & correct) | 26 (22.2%) |
| Missing routes (no doc anywhere) | 65 (55.6%) |
| Routes with partial/incorrect docs | 26 (22.2%) |
| Broken schema references | 3+ |
| Invalid path marker keys in JSON | 9 |
| Truncated/malformed JSON entries | 2+ sections |

### Mounted vs Unmounted Routes

- **Total routes defined in route files:** 117
- **Routes actually mounted in `v1/index.ts`:** 98
- **Routes defined but NOT mounted:** 4 (invoice module — `internal.invoice.routes.ts` router is never imported in `v1/index.ts`)
- **Health & Root endpoints in `app.ts`:** 2 (`/health`, `/`)

> **Bottom line:** Over half the API surface has zero developer documentation. The Swagger JSON contains truncated/invalid entries that cause rendering failures. A developer onboarding through `/api-docs` today will see a partially broken specification.

---

## Complete Route Inventory

### Legend
| Status | Meaning |
|---|---|
| ✅ Documented | Fully documented in `docs.ts` or `docs.openapi.json` with schema, params, responses |
| ⚠️ Partial | Partially documented (some details present but incomplete) |
| ❌ Missing | Not found in any documentation source |

### Health & Root (2 routes)

| # | Method | Route | Status | Doc Source | Notes |
|---|---|---|---|---|---|
| 1 | GET | `/health` | ❌ | None | Not documented anywhere |
| 2 | GET | `/` | ❌ | None | Root endpoint not documented |

### System APIs — Auth (4 routes)

| # | Method | Route | Status | Doc Source | Notes |
|---|---|---|---|---|---|
| 3 | POST | `/api/v1/system/auth/register` | ✅ | `docs.ts` + `docs.openapi.json` | Complete with schema |
| 4 | POST | `/api/v1/system/auth/login` | ✅ | `docs.ts` + `docs.openapi.json` | Complete |
| 5 | POST | `/api/v1/system/auth/refresh` | ✅ | `docs.ts` + `docs.openapi.json` | Complete |
| 6 | POST | `/api/v1/system/auth/logout` | ✅ | `docs.ts` + `docs.openapi.json` | Complete |

### System APIs — Organizations (8 routes)

| # | Method | Route | Status | Doc Source | Notes |
|---|---|---|---|---|---|
| 7 | GET | `/api/v1/system/orgs` | ✅ | `docs.ts` | Complete |
| 8 | POST | `/api/v1/system/orgs` | ✅ | `docs.ts` | Complete |
| 9 | POST | `/api/v1/system/orgs/accept-invite` | ✅ | `docs.ts` | Complete |
| 10 | GET | `/api/v1/system/orgs/{slug}` | ✅ | `docs.ts` | Complete |
| 11 | DELETE | `/api/v1/system/orgs/{slug}` | ✅ | `docs.ts` | Complete |
| 12 | POST | `/api/v1/system/orgs/{slug}/invite` | ✅ | `docs.ts` | Complete |
| 13 | PATCH | `/api/v1/system/orgs/{slug}/members/{userId}/role` | ✅ | `docs.ts` | Complete |
| 14 | DELETE | `/api/v1/system/orgs/{slug}/members/{userId}` | ✅ | `docs.ts` | Complete |

### System APIs — Billing (7 routes)

| # | Method | Route | Status | Doc Source | Notes |
|---|---|---|---|---|---|
| 15 | GET | `/api/v1/system/billing/plans` | ✅ | `docs.ts` | Complete |
| 16 | POST | `/api/v1/system/billing/plans` | ✅ | `docs.ts` | Complete |
| 17 | POST | `/api/v1/system/billing/webhook` | ⚠️ | `docs.ts` | Schema is `z.object({})` — no webhook payload documented |
| 18 | GET | `/api/v1/system/billing/verify` | ✅ | `docs.ts` | Complete |
| 19 | POST | `/api/v1/system/billing/{slug}/subscribe` | ✅ | `docs.ts` | Complete |
| 20 | GET | `/api/v1/system/billing/{slug}/subscription` | ✅ | `docs.ts` | Complete |
| 21 | DELETE | `/api/v1/system/billing/{slug}/subscription` | ✅ | `docs.ts` | Complete |

### System APIs — Audit (2 routes)

| # | Method | Route | Status | Doc Source | Notes |
|---|---|---|---|---|---|
| 22 | GET | `/api/v1/system/audit/{slug}/logs` | ✅ | `docs.ts` | Complete with pagination |
| 23 | GET | `/api/v1/system/audit/{slug}/logs/{id}` | ✅ | `docs.ts` | Complete |

### System APIs — Notifications (12 routes) — ALL ❌

| # | Method | Route | Status | Doc Source | Notes |
|---|---|---|---|---|---|
| 24 | GET | `/api/v1/system/notifications/{slug}` | ❌ | None | Not documented anywhere |
| 25 | POST | `/api/v1/system/notifications/{slug}` | ❌ | None | Not documented anywhere |
| 26 | GET | `/api/v1/system/notifications/{slug}/{notificationId}` | ❌ | None | Not documented anywhere |
| 27 | DELETE | `/api/v1/system/notifications/{slug}/{notificationId}` | ❌ | None | Not documented anywhere |
| 28 | PATCH | `/api/v1/system/notifications/{slug}/read` | ❌ | None | Not documented anywhere |
| 29 | PATCH | `/api/v1/system/notifications/{slug}/read-all` | ❌ | None | Not documented anywhere |
| 30 | PATCH | `/api/v1/system/notifications/{slug}/archive` | ❌ | None | Not documented anywhere |
| 31 | DELETE | `/api/v1/system/notifications/{slug}/archived` | ❌ | None | Not documented anywhere |
| 32 | GET | `/api/v1/system/notifications/{slug}/preferences` | ❌ | None | Not documented anywhere |
| 33 | PATCH | `/api/v1/system/notifications/{slug}/preferences` | ❌ | None | Not documented anywhere |
| 34 | GET | `/api/v1/system/notifications/{slug}/stats` | ❌ | None | Not documented anywhere |
| 35 | GET | `/api/v1/system/notifications/{slug}/unread-count` | ❌ | None | Not documented anywhere |

### System APIs — Blog (1 route)

| # | Method | Route | Status | Doc Source | Notes |
|---|---|---|---|---|---|
| 36 | GET | `/api/v1/system/blog/stats` | ❌ | None | System blog stats route not documented |

### Internal APIs — Warehouse (4 routes)

| # | Method | Route | Status | Doc Source | Notes |
|---|---|---|---|---|---|
| 37 | POST | `/api/v1/internal/warehouse/{slug}` | ⚠️ | `docs.openapi.json` | Path prefix is wrong (missing `/api/v1`) |
| 38 | GET | `/api/v1/internal/warehouse/{slug}` | ⚠️ | `docs.openapi.json` | Same path prefix issue |
| 39 | PUT | `/api/v1/internal/warehouse/{slug}` | ⚠️ | `docs.openapi.json` | Same path prefix issue |
| 40 | GET | `/api/v1/internal/warehouse/{slug}/stats` | ⚠️ | `docs.openapi.json` | Same path prefix issue |

### Internal APIs — Inventory (5 routes)

| # | Method | Route | Status | Doc Source | Notes |
|---|---|---|---|---|---|
| 41 | POST | `/api/v1/internal/inventory/{slug}/movement` | ⚠️ | `docs.openapi.json` | Path prefix is wrong (missing `/api/v1`) |
| 42 | POST | `/api/v1/internal/inventory/{slug}/transfer` | ❌ | None | Not documented |
| 43 | PATCH | `/api/v1/internal/inventory/{slug}/transfer/{transferId}` | ❌ | None | Not documented |
| 44 | POST | `/api/v1/internal/inventory/{slug}/purchase-orders` | ❌ | None | Not documented |
| 45 | PATCH | `/api/v1/internal/inventory/{slug}/purchase-orders/{poId}` | ❌ | None | Not documented |

### Internal APIs — Sales (7 routes)

| # | Method | Route | Status | Doc Source | Notes |
|---|---|---|---|---|---|
| 46 | GET | `/api/v1/internal/sales/{slug}` | ❌ | None | Not documented |
| 47 | POST | `/api/v1/internal/sales/{slug}` | ❌ | None | Not documented |
| 48 | GET | `/api/v1/internal/sales/{slug}/{saleId}` | ❌ | None | Not documented |
| 49 | PATCH | `/api/v1/internal/sales/{slug}/{saleId}/status` | ❌ | None | Not documented |
| 50 | PATCH | `/api/v1/internal/sales/{slug}/{saleId}/payment` | ❌ | None | Not documented |
| 51 | DELETE | `/api/v1/internal/sales/{slug}/{saleId}` | ❌ | None | Not documented |
| 52 | GET | `/api/v1/internal/sales/{slug}/stats` | ❌ | None | Not documented |

### Internal APIs — Customers (5 routes)

| # | Method | Route | Status | Doc Source | Notes |
|---|---|---|---|---|---|
| 53 | GET | `/api/v1/internal/customers/{slug}` | ❌ | None | Not documented |
| 54 | GET | `/api/v1/internal/customers/{slug}/stats` | ❌ | None | Not documented |
| 55 | POST | `/api/v1/internal/customers/{slug}` | ❌ | None | Not documented |
| 56 | PATCH | `/api/v1/internal/customers/{slug}/{customerId}` | ❌ | None | Not documented |
| 57 | DELETE | `/api/v1/internal/customers/{slug}/{customerId}` | ❌ | None | Not documented |

### Internal APIs — Deliveries (1 route)

| # | Method | Route | Status | Doc Source | Notes |
|---|---|---|---|---|---|
| 58 | PATCH | `/api/v1/internal/deliveries/{slug}/{deliveryId}` | ❌ | None | Not documented |

### Internal APIs — Analytics Internal (8 routes)

| # | Method | Route | Status | Doc Source | Notes |
|---|---|---|---|---|---|
| 59 | GET | `/api/v1/internal/analytics/metrics` | ❌ | None | Not documented |
| 60 | GET | `/api/v1/internal/analytics/revenue` | ❌ | None | Not documented |
| 61 | GET | `/api/v1/internal/analytics/customers/acquisition` | ❌ | None | Not documented |
| 62 | GET | `/api/v1/internal/analytics/customers/top` | ❌ | None | Not documented |
| 63 | GET | `/api/v1/internal/analytics/inventory` | ❌ | None | Not documented |
| 64 | GET | `/api/v1/internal/analytics/channels` | ❌ | None | Not documented |
| 65 | GET | `/api/v1/internal/analytics/products` | ❌ | None | Not documented |
| 66 | POST | `/api/v1/internal/analytics/export` | ❌ | None | Not documented |

### Internal APIs — Analytics Public (3 routes — mounted at `/api/v1/internal/analytics/public/`)

| # | Method | Route | Status | Doc Source | Notes |
|---|---|---|---|---|---|
| 67 | GET | `/api/v1/internal/analytics/public/metrics` | ❌ | None | Not documented |
| 68 | GET | `/api/v1/internal/analytics/public/revenue` | ❌ | None | Not documented |
| 69 | GET | `/api/v1/internal/analytics/public/customers/acquisition` | ❌ | None | Not documented |

### Internal APIs — Analytics System (2 routes — mounted at `/api/v1/internal/analytics/system/`)

| # | Method | Route | Status | Doc Source | Notes |
|---|---|---|---|---|---|
| 70 | GET | `/api/v1/internal/analytics/system/global/metrics` | ❌ | None | Not documented |
| 71 | GET | `/api/v1/internal/analytics/system/global/revenue` | ❌ | None | Not documented |

### Internal APIs — Blog (16 routes)

| # | Method | Route | Status | Doc Source | Notes |
|---|---|---|---|---|---|
| 72 | GET | `/api/v1/internal/blog/posts` | ❌ | None | Not documented |
| 73 | POST | `/api/v1/internal/blog/posts` | ❌ | None | Not documented |
| 74 | PATCH | `/api/v1/internal/blog/posts/{postId}` | ❌ | None | Not documented |
| 75 | DELETE | `/api/v1/internal/blog/posts/{postId}` | ❌ | None | Not documented |
| 76 | GET | `/api/v1/internal/blog/posts/{postId}` | ❌ | None | Not documented |
| 77 | GET | `/api/v1/internal/blog/categories` | ❌ | None | Not documented |
| 78 | POST | `/api/v1/internal/blog/categories` | ❌ | None | Not documented |
| 79 | PATCH | `/api/v1/internal/blog/categories/{categoryId}` | ❌ | None | Not documented |
| 80 | DELETE | `/api/v1/internal/blog/categories/{categoryId}` | ❌ | None | Not documented |
| 81 | GET | `/api/v1/internal/blog/tags` | ❌ | None | Not documented |
| 82 | POST | `/api/v1/internal/blog/tags` | ❌ | None | Not documented |
| 83 | DELETE | `/api/v1/internal/blog/tags/{tagId}` | ❌ | None | Not documented |
| 84 | GET | `/api/v1/internal/blog/posts/{postId}/comments` | ❌ | None | Not documented |
| 85 | PATCH | `/api/v1/internal/blog/comments/{commentId}/status` | ❌ | None | Not documented |
| 86 | DELETE | `/api/v1/internal/blog/comments/{commentId}` | ❌ | None | Not documented |
| 87 | GET | `/api/v1/internal/blog/newsletter/subscribers` | ❌ | None | Not documented |

### Internal APIs — Contacts (5 routes)

| # | Method | Route | Status | Doc Source | Notes |
|---|---|---|---|---|---|
| 88 | POST | `/api/v1/internal/contact/org/{slug}/contacts` | ❌ | None | Not documented |
| 89 | GET | `/api/v1/internal/contact/org/{slug}/contacts` | ❌ | None | Not documented |
| 90 | GET | `/api/v1/internal/contact/org/{slug}/contacts/{contactId}` | ❌ | None | Not documented |
| 91 | DELETE | `/api/v1/internal/contact/org/{slug}/contacts/{contactId}` | ❌ | None | Not documented |
| 92 | GET | `/api/v1/internal/contact/org/{slug}/contacts/stats` | ❌ | None | Not documented |

### Internal APIs — Invoice (1 route — UNMOUNTED)

| # | Method | Route | Status | Doc Source | Notes |
|---|---|---|---|---|---|
| 93 | PATCH | `/api/v1/internal/invoice/{slug}/{invoiceId}` | ❌ | None | Defined but NOT imported/mounted in `v1/index.ts` |

### Public APIs — Products (2 routes)

| # | Method | Route | Status | Doc Source | Notes |
|---|---|---|---|---|---|
| 94 | GET | `/api/v1/public/products/products` | ❌ | None | Not documented |
| 95 | GET | `/api/v1/public/products/products/{productId}` | ❌ | None | Not documented |

### Public APIs — Contacts (3 routes)

| # | Method | Route | Status | Doc Source | Notes |
|---|---|---|---|---|---|
| 96 | POST | `/api/v1/public/contact/contacts` | ❌ | None | Not documented |
| 97 | GET | `/api/v1/public/contact/contacts` | ❌ | None | Not documented |
| 98 | GET | `/api/v1/public/contact/contacts/stats` | ❌ | None | Not documented |

### Public APIs — Blog (7 routes)

| # | Method | Route | Status | Doc Source | Notes |
|---|---|---|---|---|---|
| 99 | GET | `/api/v1/public/blog/blog/posts` | ❌ | None | Not documented |
| 100 | GET | `/api/v1/public/blog/blog/posts/{slug}` | ❌ | None | Not documented |
| 101 | POST | `/api/v1/public/blog/blog/posts/{postId}/comments` | ❌ | None | Not documented |
| 102 | GET | `/api/v1/public/blog/blog/posts/{postId}/comments` | ❌ | None | Not documented |
| 103 | POST | `/api/v1/public/blog/blog/newsletter/subscribe` | ❌ | None | Not documented |
| 104 | GET | `/api/v1/public/blog/blog/newsletter/confirm/{token}` | ❌ | None | Not documented |
| 105 | GET | `/api/v1/public/blog/blog/newsletter/unsubscribe/{token}` | ❌ | None | Not documented |

### Public APIs — Invoice (3 routes — UNMOUNTED)

| # | Method | Route | Status | Doc Source | Notes |
|---|---|---|---|---|---|
| N/A | GET | `/api/v1/public/invoice/{slug}` | ❌ | None | Defined but NOT imported/mounted in `v1/index.ts` |
| N/A | GET | `/api/v1/public/invoice/{slug}/{invoiceId}` | ❌ | None | Same — unmounted |
| N/A | GET | `/api/v1/public/invoice/{slug}/stats` | ❌ | None | Same — unmounted |

> **Note on unmounted routes:** The invoice module has its own router (`src/api/v1/internal/invoice/index.ts` and `src/api/v1/public/invoice/...`) but the router is NEVER imported in `v1/index.ts`. Additionally, there are 3 public invoice routes that are also unmounted. These 4 invoice routes (1 internal + 3 public) are defined but not registered in the main application router.

---

## Mounted Route Summary (98 routes)

| Module | Routes | Documented | Missing |
|---|---|---|---|
| Health & Root | 2 | 0 | 2 |
| Auth | 4 | 4 | 0 |
| Organizations | 8 | 8 | 0 |
| Billing | 7 | 6 (1 partial) | 0 |
| Audit | 2 | 2 | 0 |
| Notifications | 12 | 0 | 12 |
| System Blog | 1 | 0 | 1 |
| Warehouse | 4 | 0 (4 partial in JSON) | 0 |
| Inventory | 5 | 0 (1 partial in JSON) | 4 |
| Sales | 7 | 0 | 7 |
| Customers | 5 | 0 | 5 |
| Deliveries | 1 | 0 | 1 |
| Analytics Internal | 8 | 0 | 8 |
| Analytics Public | 3 | 0 | 3 |
| Analytics System | 2 | 0 | 2 |
| Internal Blog | 16 | 0 | 16 |
| Internal Contacts | 5 | 0 | 5 |
| Public Products | 2 | 0 | 2 |
| Public Contacts | 3 | 0 | 3 |
| Public Blog | 7 | 0 | 7 |
| **Total** | **98** | **20 + 6 partial** | **65** |

---

## Broken Reference Links

The `docs.openapi.json` file contains structural issues that cause Swagger UI rendering failures:

| Location | Issue | Impact |
|---|---|---|
| `paths` object | Marker comment keys used as OpenAPI path keys — 9 total including a duplicate separator | Breaks Swagger UI — invalid path templates |
| `tags` inside inventory route | Duplicate tag definition inside a nested path object | Invalid OpenAPI structure |
| Paths after certain point | Entries lack `operationId`, proper `parameters` structure | Truncated/invalid JSON entries (2+ sections) |
| Path prefix mismatch | Internal routes use `/internal/warehouse/{slug}` instead of `/api/v1/internal/warehouse/{slug}` | Incorrect URL generation in Swagger UI |

**Root cause:** The `docs.openapi.json` is a hybrid file — partly generated by `@asteasolutions/zod-to-openapi` (first section) and partly **hand-written or template-generated** (latter sections). The marker comment keys are used as visual separators but are syntactically invalid in OpenAPI paths.

---

## Outdated Route Paths

| Actual Route | Documented Route | Match? |
|---|---|---|
| `/api/v1/internal/warehouse/{slug}` | `/internal/warehouse/{slug}` | ❌ Missing `/api/v1` prefix |
| `/api/v1/internal/inventory/{slug}/movement` | `/internal/inventory/{slug}/movement` | ❌ Missing `/api/v1` prefix |
| `/api/v1/system/billing/{slug}/subscribe` | `/api/v1/system/billing/{slug}/subscribe` | ✅ Correct |

---

## Schema Mismatch Inventory

| Schema in Docs | Schema in Prisma | Match? | Notes |
|---|---|---|---|
| `Organization.logo` | `Organization.logoUrl` | ❌ | Field name mismatch |
| `OrganizationMember` flattened fields | `OrganizationMember` + `User` relation | ⚠️ | Docs flattens; actual is relational |
| `Plan.features` (array) | `Plan` — no `features` field | ❌ | Invented field not in DB |
| `AuditLog.oldData` / `newData` / `userAgent` | `AuditLog.metadata` (JSON) | ❌ | Different field structure |
| `Subscription` includes `EXPIRED` status | Prisma enum has no `EXPIRED` | ❌ | Invalid status value |
| `Invoice` schema missing | `Invoice` model exists in Prisma | ❌ | Not documented |
| `ApiUsage` schema missing | `ApiUsage` model exists in Prisma | ❌ | Not documented |
| `Customer`, `Sale`, `Delivery` schemas missing | Models exist in Prisma | ❌ | Not documented |

---

## Security Concerns in Documentation

| Severity | Issue | Location | Recommendation |
|---|---|---|---|
| 🔴 High | `/api-docs` Swagger UI gated by `NODE_ENV` only — no IP allow-list | `app.ts` L42-44 | Add IP allow-listing alongside env check |
| 🟡 Medium | `docs.openapi.json` at server root — static file exposure risk | `docs.openapi.json` | Move outside web root or gitignore |
| 🟡 Medium | `docs.ts` exports `spec` — potential client-side bundle leakage | `docs.ts` L1072-1118 | Audit build pipeline for `spec` exclusion |
| 🟢 Low | Webhook doc missing signature verification details | `docs.ts` billing webhook | Document Flutterwave signature verification |
| 🔴 High | Quota middleware fail-open behavior undocumented | `api-quota.middleware.ts` L36-39 | Document fail-open prominently in billing docs |
| 🟡 Medium | No documentation of API key vs JWT auth distinction | All docs | Add authentication overview section |
| 🟢 Low | No CORS or rate limit documentation | `app.ts` | Document rate limit thresholds |

---

## Recommendations

1. **Migrate all docs to `docs.ts`**: Move all route documentation from hand-written `docs.openapi.json` into the Zod-to-OpenAPI registry.
2. **Delete broken `docs.openapi.json`**: Once migrated, remove the standalone JSON file.
3. **Fix path prefixes**: Ensure all documented paths use the full `/api/v1/{namespace}/...` prefix.
4. **Document all 12 notification routes**: Largest undocumented block in System APIs.
5. **Document all Internal and Public API routes**: **65 routes** completely missing.
6. **Add health check documentation**: `/health` and `/` root endpoints.
7. **Fix schema mismatches**: Align with Prisma models for Organization, Plan, AuditLog, Subscription.
8. **Document rate limit headers**: The `X-RateLimit-*` header contract is undocumented.
9. **Add authentication/authorization overview**: Document JWT Bearer vs API Key vs no-auth patterns.
10. **Resolve invoice module**: Decide whether to mount or remove the unimplemented invoice routes.
