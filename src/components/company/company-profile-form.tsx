"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { updateCompanyProfileAction } from "@/server/company/actions";
import { initialCompanyState } from "@/server/company/state";
import type { Company, Country } from "@/generated/prisma/client";

export function CompanyProfileForm({
  company,
  countries,
  cityName,
  email,
}: {
  company: Company;
  countries: Country[];
  cityName: string;
  email: string;
}) {
  const t = useTranslations("company");
  const [state, formAction, pending] = useActionState(
    updateCompanyProfileAction,
    initialCompanyState,
  );

  return (
    <form action={formAction} className="space-y-5">
      {state.status === "success" ? <Alert tone="success">Profil enregistré.</Alert> : null}
      {state.status === "error" && state.message !== "validation" ? (
        <Alert tone="error">{state.message}</Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("name")} htmlFor="name" error={state.fieldErrors?.name?.[0]}>
          <Input id="name" name="name" defaultValue={company.name} required />
        </Field>
        <Field label={t("legalName")} htmlFor="legalName">
          <Input id="legalName" name="legalName" defaultValue={company.legalName ?? ""} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("email")} htmlFor="email" error={state.fieldErrors?.email?.[0]}>
          <Input id="email" name="email" type="email" defaultValue={company.email ?? email} />
        </Field>
        <Field label={t("phone")} htmlFor="phone">
          <Input id="phone" name="phone" defaultValue={company.phone ?? ""} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("website")} htmlFor="website" error={state.fieldErrors?.website?.[0]}>
          <Input id="website" name="website" type="url" defaultValue={company.website ?? ""} />
        </Field>
        <Field label={t("industry")} htmlFor="industry">
          <Input id="industry" name="industry" defaultValue={company.industry ?? ""} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={t("size")} htmlFor="size">
          <Input id="size" name="size" defaultValue={company.size ?? ""} />
        </Field>
        <Field label={t("country")} htmlFor="countryId">
          <Select id="countryId" name="countryId" defaultValue={company.countryId ?? ""}>
            <option value="">—</option>
            {countries.map((country) => (
              <option key={country.id} value={country.id}>
                {country.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t("city")} htmlFor="cityName">
          <Input id="cityName" name="cityName" defaultValue={cityName} />
        </Field>
      </div>

      <Field label={t("locations")} htmlFor="locations">
        <Textarea
          id="locations"
          name="locations"
          rows={3}
          defaultValue={company.locations ?? ""}
        />
      </Field>

      <Field label={t("modalities")} htmlFor="modalities">
        <Textarea
          id="modalities"
          name="modalities"
          rows={3}
          defaultValue={company.modalities ?? ""}
        />
      </Field>

      <Field label={t("selectionCriteria")} htmlFor="selectionCriteria">
        <Textarea
          id="selectionCriteria"
          name="selectionCriteria"
          rows={4}
          defaultValue={company.selectionCriteria ?? ""}
        />
      </Field>

      <Field label={t("description")} htmlFor="description">
        <Textarea
          id="description"
          name="description"
          rows={5}
          defaultValue={company.description ?? ""}
        />
      </Field>

      <div className="flex justify-end border-t border-slate-200 pt-4">
        <Button type="submit" disabled={pending}>
          {pending ? "…" : "Enregistrer"}
        </Button>
      </div>
    </form>
  );
}
