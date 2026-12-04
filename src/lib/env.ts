import "server-only";

export const env = {
  appUrl: process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000",
  sessionSecret: process.env.SESSION_SECRET ?? "dev-insecure-session-secret-change-me",
  emailVerificationSecret:
    process.env.EMAIL_VERIFICATION_SECRET ?? "dev-insecure-verification-secret-change-me",
  passwordResetSecret: process.env.PASSWORD_RESET_SECRET ?? "dev-insecure-reset-secret-change-me",
  sessionMaxAgeDays: Number(process.env.SESSION_MAX_AGE_DAYS ?? "7"),
  rateLimitAuthMax: Number(process.env.RATE_LIMIT_AUTH_MAX ?? "5"),
  rateLimitAuthWindowSeconds: Number(process.env.RATE_LIMIT_AUTH_WINDOW_SECONDS ?? "60"),
  resendApiKey: process.env.RESEND_API_KEY ?? "",
  emailFrom: process.env.EMAIL_FROM ?? "Kaay Stage <noreply@kaaystage.example>",
  storageProvider: process.env.STORAGE_PROVIDER ?? "local",
  storageLocalDir: process.env.STORAGE_LOCAL_DIR ?? ".storage",
  s3: {
    endpoint: process.env.S3_ENDPOINT ?? "",
    region: process.env.S3_REGION ?? "",
    bucket: process.env.S3_BUCKET ?? "",
    accessKeyId: process.env.S3_ACCESS_KEY_ID ?? "",
    secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? "",
    forcePathStyle: process.env.S3_FORCE_PATH_STYLE === "true",
  },
};

export function assertProductionSecrets() {
  if (process.env.NODE_ENV === "production") {
    const missing: string[] = [];
    if (!process.env.SESSION_SECRET) missing.push("SESSION_SECRET");
    if (!process.env.EMAIL_VERIFICATION_SECRET) missing.push("EMAIL_VERIFICATION_SECRET");
    if (!process.env.PASSWORD_RESET_SECRET) missing.push("PASSWORD_RESET_SECRET");
    if (missing.length) throw new Error(`Missing production secrets: ${missing.join(", ")}`);
  }
}
