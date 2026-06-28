const BASE = "http://localhost:3000/api/v1";
const out = [];

async function call(label, method, path, body, authTok) {
  const headers = { "Content-Type": "application/json" };
  if (authTok) headers["Authorization"] = `Bearer ${authTok}`;
  const opts = { method, headers };
  if (body) opts.body = JSON.stringify(body);
  const url = path.startsWith("http") ? path : `${BASE}${path}`;
  const start = Date.now();
  let res, text, json, error;
  try {
    res = await fetch(url, { ...opts, signal: AbortSignal.timeout(15000) });
    text = await res.text();
    try { json = JSON.parse(text); } catch { json = text; }
  } catch (e) {
    error = e.message;
  }
  const status = res?.status || 0;
  const ms = Date.now() - start;
  const ok = status >= 200 && status < 300 ? "PASS" : (status === 403 ? "PERM" : "FAIL");
  const entry = { ok, label, method, path, status, ms, response: error || (typeof json === "string" ? json.slice(0, 200) : json) };
  out.push(entry);
  console.log(`[${ok}] ${label.padEnd(30)} ${method} ${path} → ${status} (${ms}ms)`);
  return json;
}

async function main() {
  const login = await call("01-login", "POST", "/system/auth/login", { email: "owner@acmebiz.com", password: "Password@123" });
  const T = login?.data?.accessToken || "";
  if (!T) { console.error("LOGIN FAILED"); return; }
  const S = "acme-business";
  const RT = login?.data?.refreshToken;

  // ── AUTH ──
  await call("02-register", "POST", "/system/auth/register", { firstName: "Full", lastName: "Test", email: "fulltest@test.com", password: "Password@123" });
  await call("03-refresh", "POST", "/system/auth/refresh", { refreshToken: RT });
  await call("04-logout-bad", "POST", "/system/auth/logout", { refreshToken: "bad" }); // expects 401

  // ── ORGS ──
  const login2 = await call("05-relogin", "POST", "/system/auth/login", { email: "owner@acmebiz.com", password: "Password@123" });
  const T2 = login2?.data?.accessToken || T;
  await call("06-orgs-list", "GET", "/system/orgs", null, T2);
  await call("07-org-detail", "GET", `/system/orgs/${S}`, null, T2);
  await call("08-org-members", "GET", `/system/orgs/${S}/members`, null, T2);
  await call("09-org-invitations", "GET", `/system/orgs/${S}/invitations`, null, T2);

  // ── PRODUCTS ──
  await call("10-products-list", "GET", `/internal/products/${S}`, null, T2);
  await call("11-products-categories", "GET", `/internal/products/${S}/categories`, null, T2);
  await call("12-products-suppliers", "GET", `/internal/products/${S}/suppliers`, null, T2);
  await call("13-products-create", "POST", `/internal/products/${S}`, { name: "Test Prod", sku: `TST-${Date.now()}`, costPrice: 100, sellingPrice: 200, unit: "piece" }, T2);

  // ── CUSTOMERS ──
  await call("14-customers-list", "GET", `/internal/customers/${S}`, null, T2);
  await call("15-customers-create", "POST", `/internal/customers/${S}`, { firstName: "TestCust", type: "REGISTERED", email: "testcust@test.com" }, T2);
  await call("16-customers-stats", "GET", `/internal/customers/${S}/stats`, null, T2);

  // ── SALES ──
  await call("17-sales-list", "GET", `/internal/sales/${S}`, null, T2);
  await call("18-sales-stats", "GET", `/internal/sales/${S}/stats`, null, T2);

  // ── INVENTORY ──
  await call("19-inventory-list", "GET", `/internal/inventory/${S}`, null, T2);

  // ── DELIVERIES ──
  await call("20-deliveries-list", "GET", `/internal/deliveries/${S}`, null, T2);
  await call("21-deliveries-stats", "GET", `/internal/deliveries/${S}/stats`, null, T2);

  // ── WAREHOUSE ──
  await call("22-warehouse", "GET", `/internal/warehouses/${S}`, null, T2);

  // ── NOTIFICATIONS ──
  await call("23-notifications-list", "GET", `/system/notifications/${S}`, null, T2);
  await call("24-notif-unread", "GET", `/system/notifications/${S}/unread-count`, null, T2);
  await call("25-notif-stats", "GET", `/system/notifications/${S}/stats`, null, T2);
  await call("26-notif-prefs", "GET", `/system/notifications/${S}/preferences`, null, T2);

  // ── BLOG ──
  await call("27-blog-public", "GET", `/public/blog/org/${S}/posts`);
  await call("28-blog-internal", "GET", `/internal/blog/${S}/posts`, null, T2);
  await call("29-blog-categories", "GET", `/internal/blog/${S}/categories`, null, T2);
  await call("30-blog-tags", "GET", `/internal/blog/${S}/tags`, null, T2);
  await call("31-newsletter-subscribers", "GET", `/internal/blog/${S}/newsletter/subscribers`, null, T2);

  // ── BILLING ──
  await call("32-billing-plans", "GET", "/system/billing/plans");
  await call("33-subscription", "GET", `/system/billing/${S}/subscription`, null, T2);

  // ── ANALYTICS ──
  await call("34-analytics-metrics", "GET", `/internal/analytics/${S}/metrics`, null, T2);
  await call("35-analytics-revenue", "GET", `/internal/analytics/${S}/revenue`, null, T2);
  await call("36-analytics-inventory", "GET", `/internal/analytics/${S}/inventory`, null, T2);
  await call("37-analytics-channels", "GET", `/internal/analytics/${S}/channels`, null, T2);
  await call("38-analytics-top-cust", "GET", `/internal/analytics/${S}/customers/top`, null, T2);

  // ── AUDIT ──
  await call("39-audit-logs", "GET", `/system/audit/${S}/logs`, null, T2);

  // ── INDUSTRIES ──
  await call("40-industries", "GET", "/internal/industries");
  await call("41-industry-term", "GET", `/internal/industries/${S}/terminology`, null, T2);

  // ── COMPLIANCE ──
  await call("42-compliance-export", "GET", "/system/compliance/me/export", null, T2);
  await call("43-compliance-consent", "GET", "/system/compliance/me/consent", null, T2);

  // ── CONTACT ──
  await call("44-contact-create", "POST", `/internal/contact/org/${S}/contacts`, { name: "Tester", email: "tester@test.com", subject: "Test", message: "Hello" }, T2);
  await call("45-contact-list", "GET", `/internal/contact/org/${S}/contacts`, null, T2);

  // ── APP LEVEL ──
  await call("46-health", "GET", "http://localhost:3000/health");
  await call("47-metrics", "GET", "http://localhost:3000/metrics");
  await call("48-version", "GET", "http://localhost:3000/version");

  // ── SUMMARY ──
  const pass = out.filter(r => r.ok === "PASS").length;
  const perm = out.filter(r => r.ok === "PERM").length;
  const fail = out.filter(r => r.ok === "FAIL").length;
  console.log(`\n=== RESULTS ===`);
  console.log(`PASS: ${pass}, PERMISSION DENIED (expected): ${perm}, FAIL: ${fail}, TOTAL: ${out.length}`);
  if (fail) out.filter(r => r.ok === "FAIL").forEach(r => console.log(`  [FAIL] ${r.label} → ${r.status} ${r.response?.message || r.response}`));

  const fs = await import("fs");
  fs.writeFileSync(new URL("./full-results.json", import.meta.url), JSON.stringify(out, null, 2));
  console.log("Results saved to full-results.json");
}

main().catch(e => console.error("FATAL:", e.message));
