"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { forgotPasswordAction } from "@/server/auth/actions";
import { initialAuthState } from "@/server/auth/state";

export function ForgotPasswordForm({ locale }: { locale: string }) {
  const t = useTranslations("auth");
  const [state, formAction, pending] = useActionState(
    forgotPasswordAction,
    initialAuthState,
  );

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      {state.status === "success" ? (
        <Alert tone="success">{t("checkEmail")}</Alert>
      ) : null}
      {state.message === "tooManyAttempts" ? (
        <Alert tone="error">{t("tooManyAttempts")}</Alert>
      ) : null}

      <Field label={t("email")} htmlFor="email" error={state.fieldErrors?.email?.[0]}>
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "…" : t("sendResetLink")}
      </Button>

      <p className="text-center text-sm">
        <Link href="/login" className="font-medium text-emerald-700">
          {t("loginTitle")}
        </Link>
      </p>
    </form>
  );
}
