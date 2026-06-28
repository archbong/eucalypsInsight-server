export const flwConfig = {
    publicKey:     process.env.FLW_PUBLIC_KEY as string,
    secretKey:     process.env.FLW_SECRET_KEY as string,
    encryptionKey: process.env.FLW_ENCRYPTION_KEY as string,
    webhookSecret: process.env.FLW_WEBHOOK_SECRET as string,
    appUrl:        process.env.APP_URL as string,
};