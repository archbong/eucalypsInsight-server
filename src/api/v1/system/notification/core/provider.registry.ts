import { EmailProvider } from "../channels/email/email.provider";
import { SMSProvider } from "../channels/sms/sms.provider";
import { PushProvider } from "../channels/push/push.provider";

export const providerRegistry = {
  email: new EmailProvider(),
  sms: new SMSProvider(),
  push: new PushProvider(),
};