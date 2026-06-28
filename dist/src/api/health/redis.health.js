"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.redisHealthCheck = redisHealthCheck;
const redis_1 = require("@lib/redis");
async function redisHealthCheck(req, res) {
    const enabled = (0, redis_1.isRedisEnabled)();
    if (!enabled) {
        res.status(200).json({
            provider: "none",
            connected: false,
            enabled: false,
            status: "disabled",
        });
        return;
    }
    const provider = (0, redis_1.getRedisProvider)();
    const connected = (0, redis_1.isRedisConnected)();
    let latencyMs = null;
    if (provider && connected) {
        const start = Date.now();
        const ok = await provider.ping();
        latencyMs = ok ? Date.now() - start : null;
    }
    res.status(connected ? 200 : 503).json({
        provider: process.env.REDIS_PROVIDER || "local",
        connected,
        enabled,
        latencyMs,
        uptime: process.uptime(),
    });
}
