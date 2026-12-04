"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { useTranslations } from "next-intl";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { applyToOfferAction } from "@/server/applications/actions";
import { initialApplicationState } from "@/server/applications/state";

function SubmitButton({ label }: { label: string }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto">
      {pending ? "…" : label}
    </Button>
  );
}

export function ApplyForm({
  locale,
  offerId,
  hasCv,
  hasCoverLetter,
}: {
  locale: string;
  offerId: string;
  hasCv: boolean;
  hasCoverLetter: boolean;
}) {
  const t = useTranslations("apply");
  const tc = useTranslations("common");
  const [state, formAction] = useActionState(applyToOfferAction, initialApplicationState);

  const errorKey = state.message;
  const errorText =
    errorKey === "cvRequired"
      ? t("cvRequired")
      : errorKey === "pdfError"
        ? t("pdfOnly")
        : errorKey === "offerClosed"
          ? t("offerClosed")
          : errorKey === "alreadyApplied"
            ? t("alreadyApplied")
            : errorKey
              ? tc("error")
              : null;

  return (
    <form action={formAction} className="space-y-6">
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="offerId" value={offerId} />

      {errorText ? <Alert tone="error">{errorText}</Alert> : null}

      <Field
        label={t("cv")}
        htmlFor="cvFile"
        hint={hasCv ? "Un CV est déjà enregistré. Téléversez un nouveau fichier pour le remplacer." : undefined}
      >
        <Input
          id="cvFile"
          name="cvFile"
          type="file"
          accept="application/pdf"
          required={!hasCv}
        />
      </Field>

      <Field label={t("coverLetterText")} htmlFor="coverLetterText">
        <Textarea id="coverLetterText" name="coverLetterText" rows={6} />
      </Field>

      <Field
        label={t("coverLetterFile")}
        htmlFor="coverLetterFile"
        hint={hasCoverLetter ? "Une lettre est déjà enregistrée. Vous pouvez la remplacer." : undefined}
      >
        <Input
          id="coverLetterFile"
          name="coverLetterFile"
          type="file"
          accept="application/pdf"
        />
      </Field>

      <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
        <SubmitButton label={t("send")} />
      </div>
    </form>
  );
}
