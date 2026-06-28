const isProduction = process.env.NODE_ENV === "production";
// __Host- prefix requires HTTPS + secure origin; skip on localhost
const prefix = isProduction ? "__Host-" : "";

export const cookieConfig = {
  refreshToken: {
    name: `${prefix}refresh_token`,
    httpOnly: true,
    secure: isProduction,
    sameSite: isProduction ? ("strict" as const) : ("lax" as const),
    path: "/api/v1/system/auth",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in ms
  },
  csrfToken: {
    name: `${prefix}csrf_token`,
    httpOnly: false, // JS must read this for double-submit
    secure: isProduction,
    sameSite: isProduction ? ("strict" as const) : ("lax" as const),
    path: "/",
    maxAge: 24 * 60 * 60 * 1000, // 24 hours (refreshed on activity)
  },
} as const;

export const AUTH_MODE =
  (process.env.AUTH_MODE as "dual" | "cookie-only") || "dual";
