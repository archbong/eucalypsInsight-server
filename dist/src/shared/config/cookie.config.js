"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.AUTH_MODE = exports.cookieConfig = void 0;
const isProduction = process.env.NODE_ENV === "production";
// __Host- prefix requires HTTPS + secure origin; skip on localhost
const prefix = isProduction ? "__Host-" : "";
exports.cookieConfig = {
    refreshToken: {
        name: `${prefix}refresh_token`,
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? "strict" : "lax",
        path: "/api/v1/system/auth",
        maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days in ms
    },
    csrfToken: {
        name: `${prefix}csrf_token`,
        httpOnly: false, // JS must read this for double-submit
        secure: isProduction,
        sameSite: isProduction ? "strict" : "lax",
        path: "/",
        maxAge: 24 * 60 * 60 * 1000, // 24 hours (refreshed on activity)
    },
};
exports.AUTH_MODE = process.env.AUTH_MODE || "dual";
