"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.PushProvider = void 0;
const firebase_admin_1 = __importDefault(require("firebase-admin"));
class PushProvider {
    async send(payload) {
        if (!payload.push)
            return;
        await firebase_admin_1.default.messaging().send({
            token: payload.push.token,
            notification: {
                title: payload.title,
                body: payload.message,
            },
            data: payload.push.data || {},
        });
    }
}
exports.PushProvider = PushProvider;
