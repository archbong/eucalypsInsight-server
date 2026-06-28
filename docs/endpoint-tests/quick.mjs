const BASE = "http://localhost:3000/api/v1";

async function go() {
  // Login
  const login = await fetch(`${BASE}/system/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email: "owner@acmebiz.com", password: "Password@123" }),
  });
  const d = await login.json();
  const T = d.data.accessToken;
  const S = "acme-business";
  console.log("Token ok:", !!T);

  const tests = [
    ["GET", `/system/orgs`],
    ["GET", `/system/orgs/${S}/members`],
    ["GET", `/internal/products/${S}`],
    ["GET", `/internal/customers/${S}`],
    ["GET", `/internal/sales/${S}`],
    ["GET", `/internal/inventory/${S}`],
    ["GET", `/internal/deliveries/${S}`],
    ["GET", `/system/notifications/${S}`],
    ["GET", `/internal/analytics/${S}/metrics`],
    ["GET", `/system/billing/${S}/subscription`],
  ];

  for (const [method, path] of tests) {
    const start = Date.now();
    try {
      const res = await fetch(`${BASE}${path}`, {
        headers: { Authorization: `Bearer ${T}` },
        signal: AbortSignal.timeout(10000),
      });
      const ms = Date.now() - start;
      const txt = await res.text();
      const ok = res.ok ? "PASS" : "FAIL";
      console.log(`[${ok}] ${method} ${path} → ${res.status} (${ms}ms) ${txt.slice(0, 100)}`);
    } catch (e) {
      const ms = Date.now() - start;
      console.log(`[FAIL] ${method} ${path} → ERROR after ${ms}ms: ${e.message}`);
    }
  }
  console.log("DONE");
}

go().catch((e) => console.error("FATAL:", e.message));
