"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateAccessToken = generateAccessToken;
exports.verifyAccessToken = verifyAccessToken;
const jsonwebtoken_1 = __importDefault(require("jsonwebtoken"));
const crypto_1 = __importDefault(require("crypto"));
const auth_config_1 = require("@shared/config/auth.config");
function generateAccessToken(context) {
    return jsonwebtoken_1.default.sign({
        sub: context.userId,
        email: context.email,
        jti: crypto_1.default.randomUUID(),
    }, auth_config_1.authConfig.accessTokenSecret, {
        expiresIn: auth_config_1.authConfig.accessTokenExpiresIn,
    });
}
function verifyAccessToken(token) {
    return jsonwebtoken_1.default.verify(token, auth_config_1.authConfig.accessTokenSecret);
}
