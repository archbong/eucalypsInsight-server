# API Monetization Documentation

**Version:** 1.0.0  
**Last Updated:** 2025-07-17  
**Applies to:** All API consumers using Internal API routes (`/api/v1/internal/*`)

---

## Overview

The SaaS platform uses a **consumption-based billing model** with tiered monthly plans. API calls made to Internal routes consume from your organization's monthly quota. Usage is tracked in real-time via Redis, with PostgreSQL as a fallback for billing reconciliation.

---

## Plan Tiers

### Available Plans

| Plan | Monthly Price | Monthly API Calls | Overage Rate (per call) | Max Members | Max Projects |
|---|---|---|---|---|---|
| **Starter** | $50/mo | 10,000 | $0.002 (0.2¢) | 5 | 10 |
| **Growth** | $150/mo | 100,000 | $0.001 (0.1¢) | 25 | 50 |
| **Enterprise** | $500/mo | Unlimited | N/A (no overage) | Unlimited | Unlimited |

> **Note:** Prices are in USD. Enterprise plans are billed annually by default. Contact sales for custom Enterprise pricing.

### Plan Features

| Feature | Starter | Growth | Enterprise |
|---|---|---|---|
| API Calls | 10,000/mo | 100,000/mo | Unlimited |
| Warehouse Management | ✅ | ✅ | ✅ |
| Inventory Tracking | ✅ | ✅ | ✅ |
| Sales Management | ✅ | ✅ | ✅ |
| Customer Management | ✅ | ✅ | ✅ |
| Analytics Dashboard | Basic | Advanced | Premium |
| Blog & CMS | ✅ | ✅ | ✅ |
| Audit Logs | 30-day retention | 90-day retention | 1-year retention |
| API Quota Alerts | ❌ | ✅ | ✅ |
| Dedicated Support | ❌ | Email | Slack + Phone |
| Custom Integrations | ❌ | ❌ | ✅ |

---

## Overage Rates

When your organization exceeds the monthly API call limit for your plan, overage charges apply:

| Plan | Overage Rate per Call | Cost per 1,000 Extra Calls |
|---|---|---|
| **Starter** | 0.2¢ ($0.002) | $2.00 |
| **Growth** | 0.1¢ ($0.001) | $1.00 |
| **Enterprise** | N/A (unlimited) | $0.00 |

Overage charges are calculated at the end of each billing cycle and added to the next invoice.

### Example Overage Costs

| Plan | Extra Calls | Overage Cost |
|---|---|---|
| Starter | 5,000 | 5,000 × $0.002 = **$10.00** |
| Starter | 50,000 | 50,000 × $0.002 = **$100.00** |
| Growth | 50,000 | 50,000 × $0.001 = **$50.00** |
| Enterprise | Any | **$0.00** |

---

## How Usage Tracking Works

The usage tracking system operates at three layers:

### Layer 1: Redis INCR (Primary)

```mermaid
sequenceDiagram
    Client->>API: Request (with org context)
    API->>apiUsageTracker: Intercept response
    apiUsageTracker->>Redis: INCR api_usage:{orgId}:{period}
    apiUsageTracker->>Redis: SETNX request:{requestId} (dedup)
    apiUsageTracker->>Client: X-RateLimit-* headers
```

- Each successful API call increments a Redis counter keyed by `api_usage:{organizationId}:{YYYY-MM}`
- The counter has a 35-day TTL (sufficient for monthly billing cycles)
- Idempotency is enforced via `SETNX request:{requestId}` — duplicate requests (e.g., retries) are not double-counted

### Layer 2: PostgreSQL Fallback (Secondary)

If Redis is unavailable, the `requireApiQuota` middleware falls back to a database aggregate query:

```typescript
const usageCount = await prisma.apiUsage.count({
  where: {
    organizationId,
    createdAt: {
      gte: startOfMonth,  // 1st of current month
      lte: endOfMonth,    // last day of current month
    },
  },
});
```

- This query counts all `ApiUsage` records for the org in the current billing period
- Used only as a fallback — Redis is the primary counter for performance

### Layer 3: Database Persistence (Async)

The `apiUsageTracker` middleware also writes a detailed record to PostgreSQL (fire-and-forget):

```typescript
await prisma.apiUsage.create({
  data: {
    organizationId,
    apiKeyId,
    endpoint: req.originalUrl,
    method: req.method,
    statusCode: res.statusCode,
    responseTimeMs,
  },
});
```

- This write is **non-blocking** — it happens after the response is sent
- Used for billing reconciliation and analytics
- Allows customers to view their usage history

### Monthly Billing Cycle

```
Month Start (1st)
  ├── Redis counter reset? No — counter accumulates
  ├── Previous month's overage calculated
  ├── Invoice generated for previous month
  └── New billing period begins

During Month
  ├── Redis tracks real-time usage
  ├── X-RateLimit-* headers returned on all Internal API responses
  └── Database records accumulate

Month End (last day)
  ├── Redis counters read for final billing
  ├── Overage charges calculated
  ├── Next month's subscription invoice generated
  └── Invoice sent via email + available via API
```

---

## Quota Enforcement Middleware

### `requireApiQuota` — Internal Routes Only

The quota middleware is applied **only to Internal API routes** (`/api/v1/internal/*`):

```typescript
// src/api/v1/index.ts
internalRouter.use(requireApiQuota);
internalRouter.use("/warehouse", warehouseRoutes);
internalRouter.use("/inventory", inventoryRoutes);
// ... other internal routes
```

**Public routes** (`/api/v1/public/*`) — no quota enforcement, but rate-limited globally to 100 req/15min.

**System routes** (`/api/v1/system/*`) — no quota enforcement, but auth routes rate-limited to 20 req/15min.

**Health routes** (`/health`, `/`) — no quota enforcement, no rate limiting.

### How Quota Check Works

```
Request comes in
  ├── Has organization context?
  │   ├── No → skip quota check (pass through)
  │   └── Yes → continue
  │
  ├── Get plan key from org or API key
  │
  ├── Look up plan limit from Plans registry
  │   ├── Enterprise (limit = null) → skip, set unlimited headers
  │   └── Starter/Growth → continue
  │
  ├── Check Redis counter for current period
  │   ├── Redis available → use counter value
  │   └── Redis unavailable → fallback to DB aggregate
  │
  ├── Current usage >= plan limit?
  │   ├── Yes AND hardLimitMode enabled → return 429 QUOTA_EXCEEDED
  │   ├── Yes AND hardLimitMode disabled → allow (overage tracked)
  │   └── No → allow
  │
  └── Attach quota info to request object
      ├── isOverage: boolean
      ├── planLimit: number | null
      └── currentUsage: number
```

### Hard Limit Mode

When `HARD_LIMIT_MODE=true` (environment variable), requests that exceed the plan quota are **blocked with HTTP 429**:

```json
{
  "success": false,
  "message": "API quota exceeded. Please upgrade your plan or wait for the next billing period.",
  "error": "QUOTA_EXCEEDED",
  "limit": 10000,
  "usage": 10050
}
```

When `HARD_LIMIT_MODE=false` (default), overage is **allowed** but tracked for billing.

---

## Rate Limit Headers Contract

Every response from Internal API routes includes the following headers:

| Header | Type | Description | Example |
|---|---|---|---|
| `X-RateLimit-Limit` | Integer or `∞` | Monthly API call limit for the plan | `10000` or `∞` (Enterprise) |
| `X-RateLimit-Used` | Integer | Total API calls made this billing period | `4523` |
| `X-RateLimit-Remaining` | Integer or `∞` | Calls remaining before overage kicks in | `5477` or `∞` (Enterprise) |
| `X-RateLimit-Reset` | Unix Timestamp | End-of-period timestamp (end of current month) | `1690847999` |
| `X-RateLimit-Overage` | Integer | Number of calls made over the plan limit | `0` (if under) or `523` (if over) |

### Header Example (Starter Plan, 4,523 calls used)

```
X-RateLimit-Limit: 10000
X-RateLimit-Used: 4523
X-RateLimit-Remaining: 5477
X-RateLimit-Overage: 0
X-RateLimit-Reset: 1690847999
```

### Header Example (Starter Plan, 10,523 calls used — overage)

```
X-RateLimit-Limit: 10000
X-RateLimit-Used: 10523
X-RateLimit-Remaining: 0
X-RateLimit-Overage: 523
X-RateLimit-Reset: 1690847999
```

### Header Example (Enterprise Plan)

```
X-RateLimit-Limit: ∞
X-RateLimit-Used: 4523
X-RateLimit-Remaining: ∞
X-RateLimit-Overage: 0
X-RateLimit-Reset: 1690847999
```

### Parsing Headers (JavaScript Example)

```typescript
function parseRateLimitHeaders(headers: Headers): RateLimitInfo {
  const limit = headers.get("X-RateLimit-Limit");
  const used = headers.get("X-RateLimit-Used");
  const remaining = headers.get("X-RateLimit-Remaining");
  const overage = headers.get("X-RateLimit-Overage");
  const reset = headers.get("X-RateLimit-Reset");

  return {
    limit: limit === "∞" ? Infinity : parseInt(limit!, 10),
    used: parseInt(used!, 10),
    remaining: remaining === "∞" ? Infinity : parseInt(remaining!, 10),
    overage: parseInt(overage!, 10),
    resetAt: new Date(parseInt(reset!, 10) * 1000),
  };
}
```

---

## Billing Scenarios

### Scenario 1: Starter Plan, Under Limit

**Plan:** Starter ($50/mo)  
**API calls made:** 8,500 of 10,000  
**Overage:** 0

| Item | Calculation | Amount |
|---|---|---|
| Monthly subscription | Fixed | $50.00 |
| Overage charges | 0 × $0.002 | $0.00 |
| **Total for month** | | **$50.00** |

### Scenario 2: Starter Plan, Over Limit

**Plan:** Starter ($50/mo)  
**API calls made:** 12,500 of 10,000  
**Overage:** 2,500 calls

| Item | Calculation | Amount |
|---|---|---|
| Monthly subscription | Fixed | $50.00 |
| Overage (first 2,500) | 2,500 × $0.002 | $5.00 |
| **Total for month** | | **$55.00** |

### Scenario 3: Growth Plan, Heavy Overage

**Plan:** Growth ($150/mo)  
**API calls made:** 250,000 of 100,000  
**Overage:** 150,000 calls

| Item | Calculation | Amount |
|---|---|---|
| Monthly subscription | Fixed | $150.00 |
| Overage (150,000) | 150,000 × $0.001 | $150.00 |
| **Total for month** | | **$300.00** |

> **Recommendation:** At this usage level, upgrading to Enterprise ($500/mo unlimited) would save $200/mo.

### Scenario 4: Enterprise Plan, High Volume

**Plan:** Enterprise ($500/mo)  
**API calls made:** 500,000  
**Overage:** N/A (unlimited)

| Item | Calculation | Amount |
|---|---|---|
| Monthly subscription | Fixed | $500.00 |
| Overage charges | Unlimited plan — no overage | $0.00 |
| **Total for month** | | **$500.00** |

### Scenario 5: Growth to Enterprise Upgrade (Mid-Cycle)

**Plan:** Starts as Growth, upgrades to Enterprise on day 15 of a 30-day month  
**API calls made:** 60,000 before upgrade, 200,000 after upgrade

| Item | Calculation | Amount |
|---|---|---|
| Growth (15 days prorated) | $150 × (15/30) | $75.00 |
| Enterprise (15 days prorated) | $500 × (15/30) | $250.00 |
| Overage (before upgrade: 0 — under 100K Growth limit) | 0 | $0.00 |
| Overage (after upgrade: 200K — Enterprise is unlimited) | 0 | $0.00 |
| **Total for month** | | **$325.00** |

---

## Idempotency Guarantees

The usage tracking system guarantees that each unique request is counted **exactly once**, even in the presence of retries or network issues.

### How Idempotency Works

1. Each request is assigned a UUID (`requestId`), either from the client via `Idempotency-Key` header or auto-generated by the middleware
2. Before recording usage, the system performs a `SETNX request:{requestId}` in Redis
3. If the key already exists (`SETNX` returns 0), the request was already counted — skip
4. The dedup key has a 24-hour TTL (sufficient for billing reconciliation)

```typescript
const dedupKey = `request:${requestId}`;
const alreadyRecorded = await redis.setnx(dedupKey, "1");
if (alreadyRecorded === 0) {
  return; // Already processed this request
}
redis.expire(dedupKey, 86400); // 24h TTL
```

### Idempotency Key (Client-Side)

Clients can provide their own idempotency key:

```
POST /api/v1/internal/sales/{slug}
Idempotency-Key: unique-transaction-id-123
Authorization: Bearer <token>
```

If the server receives the same `Idempotency-Key` within 24 hours, it will not double-count the API usage (though the request itself may still be processed depending on the endpoint).

---

## Fail-Open Behavior

The quota system is designed to **fail open** — meaning if the quota checking infrastructure fails, API requests are still allowed through:

```typescript
// api-quota.middleware.ts
checkQuota(req)
  .then((result) => { /* handle quota */ })
  .catch((err) => {
    // Fail open - don't block requests if quota check fails
    logger.error({ err }, "[requireApiQuota] Error");
    next();
  });
```

Similarly, the usage tracker fails silently:

```typescript
// api-usage.middleware.ts
try {
  // Record usage...
} catch (err: unknown) {
  // Silently fail - never crash the request for metering
  logger.error({ err: message }, "[ApiUsage] Tracking error");
}
```

**What this means for you:**
- A Redis outage will **not** block your API calls
- Usage during an outage will still be captured via database fallback
- You may see a brief lag in rate limit header accuracy during failover
- Billing reconciliation uses the database as source of truth, so you will not lose credits

---

## Renewal and Lifecycle

### Monthly Renewal

1. On the 1st of each month, the billing system:
   - Reads final Redis counters for the previous month
   - Reconciles against database records
   - Calculates any overage charges
   - Generates the invoice for the new month
   - Charges the saved payment method

2. Your API usage counter **accumulates** — it is not reset unless the subscription status changes

### Subscription States

```
TRIALING ──► ACTIVE ──► PAST_DUE ──► CANCELED
                │           │
                └───────────┘
                    (payment
                     resolved)
```

- **TRIALING:** Free trial period (if applicable). Usage is tracked but not billed.
- **ACTIVE:** Subscription is active and billing normally.
- **PAST_DUE:** Payment failed. Auto-retry for 3 days. Usage still tracked.
- **CANCELED:** Canceled at period end. Service continues until period end, then access is revoked.
- **UNPAID:** Payment overdue beyond grace period. Service suspended.

### Grace Period

- **Past due:** 3-day auto-retry window
- **Final notice:** After 7 days of non-payment, subscription moves to UNPAID
- During unpaid status: **all Internal API routes return 402 Payment Required**

### Cancellation

- Cancel at any time via `DELETE /api/v1/system/billing/{slug}/subscription`
- Subscription remains active until the end of the current billing period
- No prorated refunds for mid-cycle cancellation
- Data is retained for 30 days after cancellation (grace period for re-activation)

---

## API Reference Summary

### Billing Endpoints

| Method | Endpoint | Description | Auth | Quota |
|---|---|---|---|---|
| GET | `/api/v1/system/billing/plans` | List available plans | None | No |
| POST | `/api/v1/system/billing/plans` | Create a new plan (admin) | Bearer | No |
| POST | `/api/v1/system/billing/webhook` | Flutterwave webhook handler | None | No |
| GET | `/api/v1/system/billing/verify` | Verify payment after redirect | None | No |
| POST | `/api/v1/system/billing/{slug}/subscribe` | Subscribe to a plan | Bearer (OWNER) | No |
| GET | `/api/v1/system/billing/{slug}/subscription` | Get current subscription | Bearer | No |
| DELETE | `/api/v1/system/billing/{slug}/subscription` | Cancel subscription | Bearer (OWNER) | No |

### Usage Tracking Endpoints

| Method | Endpoint | Description | Auth | Quota |
|---|---|---|---|---|
| GET | `/api/v1/internal/analytics/public/metrics` | Usage metrics (API key) | API Key | No |
| GET | `/api/v1/internal/analytics/internal/metrics` | Detailed usage analytics | Bearer | Yes |

---

## Configuration Reference

### Environment Variables

| Variable | Default | Description |
|---|---|---|
| `HARD_LIMIT_MODE` | `false` | When `true`, block requests exceeding quota with HTTP 429 |
| `RATE_LIMIT_WINDOW_MS` | `3600000` | Rate limit window in milliseconds (1 hour) |

### Redis Keys

| Key Pattern | Type | TTL | Description |
|---|---|---|---|
| `api_usage:{orgId}:{YYYY-MM}` | String (counter) | 35 days | Monthly API call count |
| `api_overage:{orgId}:{YYYY-MM}` | String (counter) | 35 days | Monthly overage count |
| `request:{requestId}` | String (flag) | 24 hours | Idempotency dedup key |

### Configuration File

The monetization configuration is defined in `src/shared/config/monetization.config.ts`:

```typescript
export const monetizationConfig = {
  defaultPlanLimits: { api_calls: 10000 },
  defaultOverageRate: 0.1, // cents
  overageRates: {
    starter: 0.2,    // $0.002 per call
    growth: 0.1,     // $0.001 per call
    enterprise: 0.05, // $0.0005 per call (though unlimited)
  },
  hardLimitMode: process.env.HARD_LIMIT_MODE === "true",
  usageTtl: 60 * 60 * 24 * 35, // 35 days
};
```
