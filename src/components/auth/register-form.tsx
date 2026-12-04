"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import {
  registerCompanyAction,
  registerStudentAction,
} from "@/server/auth/actions";
import { initialAuthState } from "@/server/auth/state";
import type { Country } from "@/generated/prisma/client";

export function RegisterForm({
  locale,
  role,
  countries,
}: {
  locale: string;
  role: "student" | "company";
  countries: Country[];
}) {
  const t = useTranslations("auth");
  const tc = useTranslations("common");
  const action = role === "company" ? registerCompanyAction : registerStudentAction;
  const [state, formAction, pending] = useActionState(action, initialAuthState);

  if (state.status === "success") {
    return (
      <div className="space-y-4">
        <Alert tone="success">{t("checkEmail")}</Alert>
        <p className="text-sm text-slate-600">{t("verifyEmailBody")}</p>
        {state.devVerifyUrl ? (
          <Alert tone="info">
            <span className="block font-medium">Lien de développement</span>
            <a className="break-all underline" href={state.devVerifyUrl}>
              {state.devVerifyUrl}
            </a>
          </Alert>
        ) : null}
        <Link href="/login" className="text-sm font-medium text-emerald-700">
          {t("loginTitle")} →
        </Link>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="locale" value={locale} />
      {state.message === "validation" ? (
        <Alert tone="error">{t("consentRequired")}</Alert>
      ) : null}
      {state.message === "tooManyAttempts" ? (
        <Alert tone="error">{t("tooManyAttempts")}</Alert>
      ) : null}

      <div className="flex gap-2">
        <Link
          href={{ pathname: "/register", query: { role: "student" } }}
          className={`flex-1 rounded-lg border px-3 py-2 text-center text-sm font-medium ${
            role === "student"
              ? "border-emerald-700 bg-emerald-50 text-emerald-800"
              : "border-slate-300 bg-white text-slate-600"
          }`}
        >
          {t("registerStudent")}
        </Link>
        <Link
          href={{ pathname: "/register", query: { role: "company" } }}
          className={`flex-1 rounded-lg border px-3 py-2 text-center text-sm font-medium ${
            role === "company"
              ? "border-emerald-700 bg-emerald-50 text-emerald-800"
              : "border-slate-300 bg-white text-slate-600"
          }`}
        >
          {t("registerCompany")}
        </Link>
      </div>

      {role === "student" ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field
            label="Prénom"
            htmlFor="firstName"
            error={state.fieldErrors?.firstName?.[0]}
          >
            <Input id="firstName" name="firstName" autoComplete="given-name" required />
          </Field>
          <Field label="Nom" htmlFor="lastName" error={state.fieldErrors?.lastName?.[0]}>
            <Input id="lastName" name="lastName" autoComplete="family-name" required />
          </Field>
        </div>
      ) : (
        <Field
          label={tc("company")}
          htmlFor="companyName"
          error={state.fieldErrors?.companyName?.[0]}
        >
          <Input id="companyName" name="companyName" required />
        </Field>
      )}

      <Field label={t("email")} htmlFor="email" error={state.fieldErrors?.email?.[0]}>
        <Input id="email" name="email" type="email" autoComplete="email" required />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("password")} htmlFor="password" error={state.fieldErrors?.password?.[0]}>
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
      </div>

      <Field label={tc("country")} htmlFor="countryId">
        <Select id="countryId" name="countryId" defaultValue="">
          <option value="">—</option>
          {countries.map((country) => (
            <option key={country.id} value={country.id}>
              {country.name}
            </option>
          ))}
        </Select>
      </Field>

      <label className="flex items-start gap-2 text-sm text-slate-700">
        <input type="checkbox" name="consent" required className="mt-1" />
        <span>{t("consent")}</span>
      </label>
      {state.fieldErrors?.consent?.[0] ? (
        <p className="text-xs text-red-600">{state.fieldErrors.consent[0]}</p>
      ) : null}

      <Button type="submit" className="w-full" disabled={pending}>
        {pending ? "…" : t("registerTitle")}
      </Button>

      <p className="text-center text-sm text-slate-600">
        <Link href="/login" className="font-medium text-emerald-700 hover:text-emerald-900">
          {t("loginTitle")}
        </Link>
      </p>
    </form>
  );
}
