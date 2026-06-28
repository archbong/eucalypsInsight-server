"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.resolveApiKey = void 0;
const prisma_1 = require("@lib/prisma");
const crypto_1 = __importDefault(require("crypto"));
const resolveApiKey = async (req, res, next) => {
    const apiKey = req.headers["x-api-key"];
    if (!apiKey) {
        return res.status(401).json({
            success: false,
            message: "API key missing"
        });
    }
    const hash = crypto_1.default
        .createHash("sha256")
        .update(apiKey)
        .digest("hex");
    const key = await prisma_1.prisma.apiKey.findFirst({
        where: {
            keyHash: hash,
            revoked: false
        },
        include: {
            organization: true
        }
    });
    if (!key) {
        return res.status(401).json({
            success: false,
            message: "Invalid API key"
        });
    }
    req.org = key.organization;
    next();
};
exports.resolveApiKey = resolveApiKey;
