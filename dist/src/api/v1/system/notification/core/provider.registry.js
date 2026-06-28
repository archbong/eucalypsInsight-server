"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.providerRegistry = void 0;
const email_provider_1 = require("../channels/email/email.provider");
const sms_provider_1 = require("../channels/sms/sms.provider");
const push_provider_1 = require("../channels/push/push.provider");
exports.providerRegistry = {
    email: new email_provider_1.EmailProvider(),
    sms: new sms_provider_1.SMSProvider(),
    push: new push_provider_1.PushProvider(),
};
