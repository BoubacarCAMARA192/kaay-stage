"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { resetPasswordAction } from "@/server/auth/actions";
import { initialAuthState } from "@/server/auth/state";

export function ResetPasswordForm({
  locale,
  token,
}: {
  locale: string;
  token: string;
}) {
  const t = useTranslations("auth");
  const [state, formAction, pending] = useActionState(
    resetPasswordAction,
    initialAuthState,
  );

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="token" value={token} />

      {state.message === "invalidToken" ? (
        <Alert tone="error">{t("invalidToken")}</Alert>
      ) : null}
      {state.message === "validation" ? (
        <Alert tone="error">{t("invalidToken")}</Alert>
      ) : null}

      <Field label={t("newPassword")} htmlFor="password" error={state.fieldErrors?.password?.[0]}>
        <Input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
        />
      </Field>
      <Field
        label={t("confirmPassword")}
        htmlFor="confirmPassword"
        error={state.fieldErrors?.confirmPassword?.[0]}
      >
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
        />
      </Field>

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "…" : t("resetPassword")}
      </Button>
    </form>
  );
}
