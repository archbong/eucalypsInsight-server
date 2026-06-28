export const authConfig = {
  accessTokenSecret: process.env.JWT_ACCESS_SECRET as string,
  refreshTokenSecret: process.env.JWT_REFRESH_SECRET as string,
  accessTokenExpiresIn: process.env.ACCESS_TOKEN_EXPIRES_IN || "15m",
  refreshTokenExpiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || "7d",
  bcryptRounds: parseInt(process.env.BCRYPT_ROUNDS || "12"),
  accessTokenExpiresInMs: 15 * 60 * 1000, // 15 minutes
  refreshTokenExpiresInMs: 7 * 24 * 60 * 60 * 1000, // 7 days
};
