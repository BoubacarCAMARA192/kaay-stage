"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { routing } from "@/i18n/routing";
import { hashPassword, verifyPassword } from "./password";
import { checkRateLimit, resetRateLimit } from "./rate-limit";
import { createSession, destroySession } from "./session";
import { generateToken, hashToken } from "./tokens";
import {
  forgotPasswordSchema,
  loginSchema,
  registerCompanySchema,
  registerStudentSchema,
  resendVerificationSchema,
  resetPasswordSchema,
  verifyEmailSchema,
} from "./schemas";
import { sendEmail } from "@/server/email/send-email";
import {
  passwordResetTemplate,
  verifyEmailTemplate,
} from "@/server/email/templates";
import type { AuthState } from "./state";

function safeLocale(locale: unknown): string {
  return typeof locale === "string" && routing.locales.includes(locale as never)
    ? locale
    : routing.defaultLocale;
}

async function getClientIp(): Promise<string> {
  const h = await headers();
  return (
    h.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    h.get("x-real-ip") ||
    "unknown"
  );
}

function rateLimitKey(prefix: string, ip: string, email?: string) {
  return `${prefix}:${ip}:${email ?? ""}`.toLowerCase();
}

function validateRateLimit(key: string): AuthState | null {
  const result = checkRateLimit(
    key,
    env.rateLimitAuthMax,
    env.rateLimitAuthWindowSeconds,
  );
  if (!result.allowed) {
    return { status: "error", message: "tooManyAttempts" };
  }
  return null;
}

async function createEmailVerification(userId: string): Promise<string> {
  const token = generateToken();
  const tokenHash = hashToken(token);
  await db.emailVerificationToken.deleteMany({ where: { userId } });
  await db.emailVerificationToken.create({
    data: {
      userId,
      tokenHash,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  });
  return token;
}

async function sendVerificationEmail(opts: {
  email: string;
  token: string;
  locale: string;
}): Promise<string> {
  const url = `${env.appUrl}/${opts.locale}/verify-email?token=${encodeURIComponent(opts.token)}`;
  const template = verifyEmailTemplate({ url });
  await sendEmail({ to: opts.email, ...template });
  return url;
}

export async function registerStudentAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const locale = safeLocale(formData.get("locale"));
  const raw = {
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
    countryId: formData.get("countryId") || undefined,
    cityId: formData.get("cityId") || undefined,
    consent: formData.get("consent"),
    locale,
  };

  const parsed = registerStudentSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      status: "error",
      message: "validation",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const ip = await getClientIp();
  const limited = validateRateLimit(rateLimitKey("register", ip, parsed.data.email));
  if (limited) return limited;

  const existing = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (existing) {
    return {
      status: "error",
      message: "validation",
      fieldErrors: { email: ["Un compte existe déjà avec cet e-mail."] },
    };
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const user = await db.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        email: parsed.data.email,
        passwordHash,
        role: "STUDENT",
        status: "PENDING_VERIFICATION",
        locale,
        consentGivenAt: new Date(),
        countryId: parsed.data.countryId,
        cityId: parsed.data.cityId,
        student: {
          create: {
            firstName: parsed.data.firstName,
            lastName: parsed.data.lastName,
            countryId: parsed.data.countryId,
            cityId: parsed.data.cityId,
          },
        },
      },
    });
    return created;
  });

  const token = await createEmailVerification(user.id);
  const url = await sendVerificationEmail({
    email: user.email,
    token,
    locale,
  });

  return {
    status: "success",
    message: "verificationSent",
    devVerifyUrl: process.env.NODE_ENV !== "production" ? url : undefined,
  };
}

export async function registerCompanyAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const locale = safeLocale(formData.get("locale"));
  const raw = {
    companyName: formData.get("companyName"),
    email: formData.get("email"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
    countryId: formData.get("countryId") || undefined,
    cityId: formData.get("cityId") || undefined,
    consent: formData.get("consent"),
    locale,
  };

  const parsed = registerCompanySchema.safeParse(raw);
  if (!parsed.success) {
    return {
      status: "error",
      message: "validation",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const ip = await getClientIp();
  const limited = validateRateLimit(rateLimitKey("register", ip, parsed.data.email));
  if (limited) return limited;

  const existing = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (existing) {
    return {
      status: "error",
      message: "validation",
      fieldErrors: { email: ["Un compte existe déjà avec cet e-mail."] },
    };
  }

  const passwordHash = await hashPassword(parsed.data.password);
  const user = await db.$transaction(async (tx) => {
    return tx.user.create({
      data: {
        email: parsed.data.email,
        passwordHash,
        role: "COMPANY",
        status: "PENDING_VERIFICATION",
        locale,
        consentGivenAt: new Date(),
        countryId: parsed.data.countryId,
        cityId: parsed.data.cityId,
        company: {
          create: {
            name: parsed.data.companyName,
            email: parsed.data.email,
            verificationStatus: "PENDING",
            countryId: parsed.data.countryId,
            cityId: parsed.data.cityId,
          },
        },
      },
    });
  });

  const token = await createEmailVerification(user.id);
  const url = await sendVerificationEmail({
    email: user.email,
    token,
    locale,
  });

  return {
    status: "success",
    message: "verificationSent",
    devVerifyUrl: process.env.NODE_ENV !== "production" ? url : undefined,
  };
}

export async function loginAction(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const locale = safeLocale(formData.get("locale"));
  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    locale,
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "validation",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const ip = await getClientIp();
  const key = rateLimitKey("login", ip, parsed.data.email);
  const limited = validateRateLimit(key);
  if (limited) return limited;

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (!user) {
    return { status: "error", message: "invalidCredentials" };
  }

  if (user.status === "SUSPENDED") {
    return { status: "error", message: "accountSuspended" };
  }

  const valid = await verifyPassword(parsed.data.password, user.passwordHash);
  if (!valid) {
    return { status: "error", message: "invalidCredentials" };
  }

  if (!user.emailVerified || user.status === "PENDING_VERIFICATION") {
    return { status: "error", message: "emailNotVerified" };
  }

  if (user.status === "DELETED") {
    return { status: "error", message: "invalidCredentials" };
  }

  resetRateLimit(key);
  await db.user.update({
    where: { id: user.id },
    data: { lastLoginAt: new Date(), locale },
  });

  await createSession(user);
  redirect(`/${locale}/dashboard`);
}

export async function logoutAction(formData: FormData): Promise<void> {
  const locale = safeLocale(formData.get("locale"));
  await destroySession();
  redirect(`/${locale}`);
}

export async function verifyEmailAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const locale = safeLocale(formData.get("locale"));
  const parsed = verifyEmailSchema.safeParse({
    token: formData.get("token"),
    locale,
  });
  if (!parsed.success) {
    return { status: "error", message: "invalidToken" };
  }

  const tokenHash = hashToken(parsed.data.token);
  const token = await db.emailVerificationToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!token || token.expiresAt < new Date()) {
    return { status: "error", message: "invalidToken" };
  }

  await db.$transaction([
    db.user.update({
      where: { id: token.userId },
      data: {
        emailVerified: new Date(),
        status: token.user.status === "PENDING_VERIFICATION" ? "ACTIVE" : token.user.status,
      },
    }),
    db.emailVerificationToken.delete({ where: { id: token.id } }),
  ]);

  return { status: "success", message: "alreadyVerified" };
}

export async function resendVerificationAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const locale = safeLocale(formData.get("locale"));
  const parsed = resendVerificationSchema.safeParse({
    email: formData.get("email"),
    locale,
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "validation",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const ip = await getClientIp();
  const limited = validateRateLimit(
    rateLimitKey("resend-verification", ip, parsed.data.email),
  );
  if (limited) return limited;

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (!user || user.emailVerified) {
    return { status: "success", message: "verificationSent" };
  }

  const token = await createEmailVerification(user.id);
  const url = await sendVerificationEmail({ email: user.email, token, locale });

  return {
    status: "success",
    message: "verificationSent",
    devVerifyUrl: process.env.NODE_ENV !== "production" ? url : undefined,
  };
}

export async function forgotPasswordAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const locale = safeLocale(formData.get("locale"));
  const parsed = forgotPasswordSchema.safeParse({
    email: formData.get("email"),
    locale,
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "validation",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const ip = await getClientIp();
  const limited = validateRateLimit(rateLimitKey("forgot-password", ip, parsed.data.email));
  if (limited) return limited;

  const user = await db.user.findUnique({ where: { email: parsed.data.email } });
  if (user) {
    const token = generateToken();
    const tokenHash = hashToken(token);
    await db.passwordResetToken.deleteMany({ where: { userId: user.id } });
    await db.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      },
    });

    const url = `${env.appUrl}/${locale}/reset-password?token=${encodeURIComponent(token)}`;
    const template = passwordResetTemplate({ url });
    await sendEmail({ to: user.email, ...template });
  }

  return { status: "success", message: "checkEmail" };
}

export async function resetPasswordAction(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const locale = safeLocale(formData.get("locale"));
  const parsed = resetPasswordSchema.safeParse({
    token: formData.get("token"),
    password: formData.get("password"),
    confirmPassword: formData.get("confirmPassword"),
    locale,
  });
  if (!parsed.success) {
    return {
      status: "error",
      message: "validation",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const tokenHash = hashToken(parsed.data.token);
  const token = await db.passwordResetToken.findUnique({
    where: { tokenHash },
    include: { user: true },
  });

  if (!token || token.usedAt || token.expiresAt < new Date()) {
    return { status: "error", message: "invalidToken" };
  }

  const passwordHash = await hashPassword(parsed.data.password);
  await db.$transaction([
    db.user.update({
      where: { id: token.userId },
      data: {
        passwordHash,
        sessionVersion: { increment: 1 },
      },
    }),
    db.passwordResetToken.update({
      where: { id: token.id },
      data: { usedAt: new Date() },
    }),
  ]);

  await destroySession();
  redirect(`/${locale}/login?reset=1`);
}
