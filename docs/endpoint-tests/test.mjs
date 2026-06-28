#!/usr/bin/env node
// Run: node test.mjs
// Tests all API endpoints with seeded credentials

const BASE = "http://localhost:3000/api/v1";
const out = [];

async function call(label, method, path, body, auth = false, tok = "") {
  const headers = { "Content-Type": "application/json" };
  if (auth && tok) headers["Authorization"] = `Bearer ${tok}`;

  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);

  const url = path.startsWith("http") ? path : `${BASE}${path}`;
  const start = Date.now();
  let res, text, json, error;

  try {
    res = await fetch(url, opts);
    text = await res.text();
    try { json = JSON.parse(text); } catch { json = text; }
  } catch (e) {
    error = e.message;
  }

  const status = res?.status || 0;
  const ms = Date.now() - start;
  const ok = status >= 200 && status < 300 ? "PASS" : "FAIL";
  const result = { ok, label, method, path, status, ms, response: error || json };
  out.push(result);
  console.log(`[${ok}] ${label} → ${status} (${ms}ms)`);
  return json;
}

async function main() {
  // 1. LOGIN
  const login = await call("01-login", "POST", "/system/auth/login", { email: "owner@acmebiz.com", password: "Password@123" });
  const T = login?.data?.accessToken || "";
  if (!T) { console.error("LOGIN FAILED"); process.exit(1); }

  // 2. REGISTER new user
  await call("02-register", "POST", "/system/auth/register", { firstName: "Test", lastName: "Runner", email: "testrunner@test.com", password: "Password@123" });

  // 3. GET ORGS
  const orgs = await call("03-orgs", "GET", "/system/orgs", null, true, T);
  const S = orgs?.data?.[0]?.slug || "acme-business";
  console.log(`   Org slug: ${S}`);

  // 4. REFRESH
  const rt = login?.data?.refreshToken;
  await call("04-refresh", "POST", "/system/auth/refresh", { refreshToken: rt });

  // 5. ORG DETAIL
  await call("05-org-detail", "GET", `/system/orgs/${S}`, null, true, T);

  // 6. MEMBERS
  await call("06-members", "GET", `/system/orgs/${S}/members`, null, true, T);

  // 7. PRODUCTS
  await call("07-products", "GET", `/internal/products/${S}`, null, true, T);

  // 8. CATEGORIES
  await call("08-categories", "GET", `/internal/products/${S}/categories`, null, true, T);

  // 9. SUPPLIERS
  await call("09-suppliers", "GET", `/internal/products/${S}/suppliers`, null, true, T);

  // 10. CUSTOMERS
  await call("10-customers", "GET", `/internal/customers/${S}`, null, true, T);

  // 11. SALES
  await call("11-sales", "GET", `/internal/sales/${S}`, null, true, T);

  // 12. INVENTORY
  await call("12-inventory", "GET", `/internal/inventory/${S}`, null, true, T);

  // 13. WAREHOUSE
  await call("13-warehouse", "GET", `/internal/warehouses/${S}`, null, true, T);

  // 14. DELIVERIES
  await call("14-deliveries", "GET", `/internal/deliveries/${S}`, null, true, T);

  // 15. NOTIFICATIONS
  await call("15-notifications", "GET", `/system/notifications/${S}`, null, true, T);

  // 16. NOTIF UNREAD
  await call("16-notif-unread", "GET", `/system/notifications/${S}/unread-count`, null, true, T);

  // 17. NOTIF STATS
  await call("17-notif-stats", "GET", `/system/notifications/${S}/stats`, null, true, T);

  // 18. ANALYTICS METRICS
  await call("18-analytics-metrics", "GET", `/internal/analytics/${S}/metrics`, null, true, T);

  // 19. ANALYTICS REVENUE
  await call("19-analytics-revenue", "GET", `/internal/analytics/${S}/revenue`, null, true, T);

  // 20. ANALYTICS INVENTORY
  await call("20-analytics-inventory", "GET", `/internal/analytics/${S}/inventory`, null, true, T);

  // 21. ANALYTICS CHANNELS
  await call("21-analytics-channels", "GET", `/internal/analytics/${S}/channels`, null, true, T);

  // 22. ANALYTICS CUSTOMERS
  await call("22-analytics-customers", "GET", `/internal/analytics/${S}/customers/acquisition`, null, true, T);

  // 23. ANALYTICS TOP CUSTOMERS
  await call("23-top-customers", "GET", `/internal/analytics/${S}/customers/top`, null, true, T);

  // 24. BLOG PUBLIC
  await call("24-blog-public", "GET", `/public/blog/org/${S}/posts`);

  // 25. BLOG INTERNAL
  await call("25-blog-internal", "GET", `/internal/blog/${S}/posts`, null, true, T);

  // 26. BLOG CATEGORIES
  await call("26-blog-categories", "GET", `/internal/blog/${S}/categories`, null, true, T);

  // 27. BLOG TAGS
  await call("27-blog-tags", "GET", `/internal/blog/${S}/tags`, null, true, T);

  // 28. NEWSLETTER SUBSCRIBERS
  await call("28-newsletter", "GET", `/internal/blog/${S}/newsletter/subscribers`, null, true, T);

  // 29. BILLING PLANS
  await call("29-billing-plans", "GET", "/system/billing/plans");

  // 30. SUBSCRIPTION
  await call("30-subscription", "GET", `/system/billing/${S}/subscription`, null, true, T);

  // 31. AUDIT LOGS
  await call("31-audit-logs", "GET", `/system/audit/${S}`, null, true, T);

  // 32. INDUSTRIES
  await call("32-industries", "GET", "/internal/industries");

  // 33. INDUSTRY TERMINOLOGY
  await call("33-industry-term", "GET", `/internal/industries/${S}/terminology`, null, true, T);

  // 34. HEALTH
  await call("34-health", "GET", "http://localhost:3000/health");

  // 35. METRICS
  await call("35-metrics", "GET", "http://localhost:3000/metrics");

  // 36. VERSION
  await call("36-version", "GET", "http://localhost:3000/version");

  // 37. COMPLIANCE EXPORT
  await call("37-compliance-export", "GET", "/system/compliance/me/export", null, true, T);

  // 38. COMPLIANCE CONSENT
  await call("38-compliance-consent", "GET", "/system/compliance/me/consent", null, true, T);

  // 39. SALES STATS
  await call("39-sales-stats", "GET", `/internal/sales/${S}/stats`, null, true, T);

  // 40. DELIVERY STATS
  await call("40-delivery-stats", "GET", `/internal/deliveries/${S}/stats`, null, true, T);

  // 41. PUBLIC PRODUCTS
  await call("41-public-products", "GET", `/public/products/${S}`);

  // 42. CREATE PRODUCT
  const newP = await call("42-create-product", "POST", `/internal/products/${S}`, {
    name: "API Test Product",
    sku: `API-TEST-${Date.now()}`,
    costPrice: 500,
    sellingPrice: 1000,
    unit: "piece",
  }, true, T);

  // 43. CREATE SALE using the new product
  if (newP?.data?.id) {
    await call("43-create-sale", "POST", `/internal/sales/${S}`, {
      paymentMethod: "CASH",
      amountPaid: 1000,
      items: [{ productId: newP.data.id, quantity: 1, unitPrice: 1000, discountAmount: 0 }],
    }, true, T);
  }

  // 44. LOGOUT
  await call("44-logout", "POST", "/system/auth/logout", { refreshToken: rt });

  // SUMMARY
  const pass = out.filter(r => r.ok === "PASS").length;
  const fail = out.filter(r => r.ok === "FAIL").length;
  console.log(`\n=== DONE ===`);
  console.log(`Pass: ${pass}, Fail: ${fail}, Total: ${out.length}`);
  if (fail) {
    console.log("\nFAILURES:");
    out.filter(r => r.ok === "FAIL").forEach(r => console.log(`  [FAIL] ${r.label} → ${r.status} — ${JSON.stringify(r.response).slice(0, 200)}`));
  }

  // Save results
  const fs = await import("fs");
  fs.writeFileSync(new URL("./results.json", import.meta.url), JSON.stringify(out, null, 2));
  console.log("Results saved to results.json");
}

main().catch(e => { console.error("FATAL:", e.message); process.exit(1); });
