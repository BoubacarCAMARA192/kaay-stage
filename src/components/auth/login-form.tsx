"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { loginAction } from "@/server/auth/actions";
import { initialAuthState } from "@/server/auth/state";

export function LoginForm({ locale }: { locale: string }) {
  const t = useTranslations("auth");
  const [state, formAction, pending] = useActionState(loginAction, initialAuthState);

  const message =
    state.message === "invalidCredentials"
      ? t("invalidCredentials")
      : state.message === "emailNotVerified"
        ? t("emailNotVerified")
        : state.message === "accountSuspended"
          ? t("accountSuspended")
          : state.message === "tooManyAttempts"
            ? t("tooManyAttempts")
            : state.message === "validation"
              ? t("invalidCredentials")
              : null;

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      {message ? <Alert tone="error">{message}</Alert> : null}

      <Field
        label={t("email")}
        htmlFor="email"
        error={state.fieldErrors?.email?.[0]}
      >
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>

      <Field
        label={t("password")}
        htmlFor="password"
        error={state.fieldErrors?.password?.[0]}
      >
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
        />
      </Field>

      <div className="flex items-center justify-between text-sm">
        <Link
          href="/forgot-password"
          className="font-medium text-emerald-700 hover:text-emerald-900"
        >
          {t("forgotPassword")}
        </Link>
        <Link href="/register" className="text-slate-600 hover:text-slate-900">
          {t("registerTitle")}
        </Link>
      </div>

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "…" : t("loginTitle")}
      </Button>
    </form>
  );
}
