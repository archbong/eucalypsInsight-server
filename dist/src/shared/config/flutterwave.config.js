"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.flwConfig = void 0;
exports.flwConfig = {
    publicKey: process.env.FLW_PUBLIC_KEY,
    secretKey: process.env.FLW_SECRET_KEY,
    encryptionKey: process.env.FLW_ENCRYPTION_KEY,
    webhookSecret: process.env.FLW_WEBHOOK_SECRET,
    appUrl: process.env.APP_URL,
};
