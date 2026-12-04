"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  createOfferAction,
  updateOfferAction,
} from "@/server/company/actions";
import { initialCompanyState } from "@/server/company/state";
import type { Country, Offer } from "@/generated/prisma/client";

export function OfferForm({
  locale,
  countries,
  offer,
  cityName,
}: {
  locale: string;
  countries: Country[];
  offer?: Offer;
  cityName: string;
}) {
  const t = useTranslations("offerForm");
  const action = offer ? updateOfferAction : createOfferAction;
  const [state, formAction, pending] = useActionState(action, initialCompanyState);

  return (
    <form action={formAction} className="space-y-5">
      <input type="hidden" name="locale" value={locale} />
      {offer ? <input type="hidden" name="offerId" value={offer.id} /> : null}

      {state.status === "error" && state.message === "companyNotVerified" ? (
        <Alert tone="warning">
          Votre entreprise doit être vérifiée par un administrateur avant de soumettre
          une offre.
        </Alert>
      ) : null}
      {state.status === "error" && state.message === "validation" ? (
        <Alert tone="error">Veuillez corriger les champs indiqués.</Alert>
      ) : null}

      <Field label={t("title")} htmlFor="title" error={state.fieldErrors?.title?.[0]}>
        <Input id="title" name="title" defaultValue={offer?.title ?? ""} required />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("domain")} htmlFor="domain" error={state.fieldErrors?.domain?.[0]}>
          <Input id="domain" name="domain" defaultValue={offer?.domain ?? ""} required />
        </Field>
        <Field label={t("duration")} htmlFor="duration" error={state.fieldErrors?.duration?.[0]}>
          <Input id="duration" name="duration" defaultValue={offer?.duration ?? "3 mois"} required />
        </Field>
      </div>

      <Field
        label={t("description")}
        htmlFor="description"
        error={state.fieldErrors?.description?.[0]}
      >
        <Textarea
          id="description"
          name="description"
          rows={8}
          defaultValue={offer?.description ?? ""}
          required
        />
      </Field>

      <Field label={t("requiredProfile")} htmlFor="requiredProfile">
        <Textarea
          id="requiredProfile"
          name="requiredProfile"
          rows={4}
          defaultValue={offer?.requiredProfile ?? ""}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={t("country")} htmlFor="countryId" error={state.fieldErrors?.countryId?.[0]}>
          <Select id="countryId" name="countryId" defaultValue={offer?.countryId ?? ""} required>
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
        <Field label={t("locationText")} htmlFor="locationText">
          <Input id="locationText" name="locationText" defaultValue={offer?.locationText ?? ""} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Field label={t("durationWeeks")} htmlFor="durationWeeks">
          <Input
            id="durationWeeks"
            name="durationWeeks"
            type="number"
            min={1}
            defaultValue={offer?.durationWeeks ?? ""}
          />
        </Field>
        <Field label={t("startDate")} htmlFor="startDate">
          <Input
            id="startDate"
            name="startDate"
            type="date"
            defaultValue={offer?.startDate ? offer.startDate.toISOString().slice(0, 10) : ""}
          />
        </Field>
        <Field label={t("deadline")} htmlFor="deadline" error={state.fieldErrors?.deadline?.[0]}>
          <Input
            id="deadline"
            name="deadline"
            type="date"
            defaultValue={offer?.deadline ? offer.deadline.toISOString().slice(0, 10) : ""}
            required
          />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("type")} htmlFor="type">
          <Select id="type" name="type" defaultValue={offer?.type ?? "ONSITE"}>
            <option value="ONSITE">Présentiel</option>
            <option value="REMOTE">Distanciel</option>
            <option value="HYBRID">Hybride</option>
          </Select>
        </Field>
        <Field label={t("level")} htmlFor="level">
          <Select id="level" name="level" defaultValue={offer?.level ?? "OTHER"}>
            <option value="HIGH_SCHOOL">Lycée</option>
            <option value="BACHELOR">Licence</option>
            <option value="MASTER">Master</option>
            <option value="ENGINEERING">Ingénierie</option>
            <option value="PHD">Doctorat</option>
            <option value="OTHER">Autre</option>
          </Select>
        </Field>
      </div>

      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" name="paid" defaultChecked={offer?.paid ?? false} />
        {t("paid")}
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("salaryAmount")} htmlFor="salaryAmount">
          <Input
            id="salaryAmount"
            name="salaryAmount"
            type="number"
            min={0}
            step="0.01"
            defaultValue={offer?.salaryAmount ?? ""}
          />
        </Field>
        <Field label={t("salaryCurrency")} htmlFor="salaryCurrency">
          <Input
            id="salaryCurrency"
            name="salaryCurrency"
            maxLength={3}
            placeholder="XOF"
            defaultValue={offer?.salaryCurrency ?? ""}
          />
        </Field>
      </div>

      <label className="flex items-center gap-2 text-sm text-slate-700">
        <input type="checkbox" name="submitForReview" defaultChecked={offer?.status === "PUBLISHED" || offer?.status === "PENDING_REVIEW"} />
        Soumettre pour validation
      </label>

      <div className="flex justify-end border-t border-slate-200 pt-4">
        <Button type="submit" disabled={pending}>
          {pending ? "…" : t("save")}
        </Button>
      </div>
    </form>
  );
}
