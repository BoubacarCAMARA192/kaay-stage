"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  resendVerificationAction,
  verifyEmailAction,
} from "@/server/auth/actions";
import { initialAuthState } from "@/server/auth/state";

export function VerifyEmailForm({
  locale,
  token,
}: {
  locale: string;
  token: string;
}) {
  const t = useTranslations("auth");
  const [state, formAction, pending] = useActionState(verifyEmailAction, initialAuthState);

  if (state.status === "success") {
    return (
      <Alert tone="success">
        <p>{t("alreadyVerified")}</p>
        <a href={`/${locale}/login`} className="mt-2 inline-block font-medium underline">
          {t("loginTitle")}
        </a>
      </Alert>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="token" value={token} />
      {state.message === "invalidToken" ? (
        <Alert tone="error">{t("invalidToken")}</Alert>
      ) : null}
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "…" : t("verifyEmailTitle")}
      </Button>
    </form>
  );
}

export function ResendVerificationForm({ locale }: { locale: string }) {
  const t = useTranslations("auth");
  const [state, formAction, pending] = useActionState(
    resendVerificationAction,
    initialAuthState,
  );

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      {state.status === "success" ? (
        <>
          <Alert tone="success">{t("verificationSent")}</Alert>
          {state.devVerifyUrl ? (
            <Alert tone="info">
              <a className="break-all underline" href={state.devVerifyUrl}>
                {state.devVerifyUrl}
              </a>
            </Alert>
          ) : null}
        </>
      ) : null}
      {state.message === "tooManyAttempts" ? (
        <Alert tone="error">{t("tooManyAttempts")}</Alert>
      ) : null}
      <Field label={t("email")} htmlFor="resend-email" error={state.fieldErrors?.email?.[0]}>
        <Input id="resend-email" name="email" type="email" required />
      </Field>
      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "…" : t("resendVerification")}
      </Button>
    </form>
  );
}
