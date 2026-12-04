"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import type { Student } from "@/generated/prisma/client";

export function RecutConnectForm({ student, locale }: { student: Student; locale: string }) {
  const t = useTranslations("recutConnect");
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    setLoading(true);
    setSaved(false);
    try {
      const response = await fetch(`/api/recut-connect?locale=${locale}`, { method: "POST", body: formData });
      if (response.ok) {
        setSaved(true);
        router.refresh();
      }
    } catch {
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={t("firstName")} htmlFor="rc-firstName">
          <Input id="rc-firstName" name="firstName" defaultValue={student.firstName} required />
        </Field>
        <Field label={t("lastName")} htmlFor="rc-lastName">
          <Input id="rc-lastName" name="lastName" defaultValue={student.lastName} required />
        </Field>
        <Field label={t("formation")} htmlFor="rc-formation">
          <Input id="rc-formation" name="formation" defaultValue={student.formation ?? ""} />
        </Field>
        <Field label={t("filiere")} htmlFor="rc-filiere">
          <Input id="rc-filiere" name="filiere" defaultValue={student.filiere ?? ""} />
        </Field>
        <Field label={t("university")} htmlFor="rc-university">
          <Input id="rc-university" name="university" defaultValue={student.university ?? ""} />
        </Field>
        <Field label={t("phone")} htmlFor="rc-phone">
          <Input id="rc-phone" name="phone" defaultValue={student.phone ?? ""} />
        </Field>
        <Field label="LinkedIn" htmlFor="rc-linkedin">
          <Input id="rc-linkedin" name="linkedinUrl" type="url" defaultValue={student.linkedinUrl ?? ""} />
        </Field>
        <Field label="Portfolio" htmlFor="rc-portfolio">
          <Input id="rc-portfolio" name="portfolioUrl" type="url" defaultValue={student.portfolioUrl ?? ""} />
        </Field>
      </div>
      <Field label={t("bio")} htmlFor="rc-bio">
        <Textarea id="rc-bio" name="bio" rows={3} defaultValue={student.bio ?? ""} />
      </Field>
      <Button type="submit" disabled={loading}>
        {t("saveProfile")}
      </Button>
      {saved ? <p className="text-sm text-emerald-800">{t("saved")}</p> : null}
    </form>
  );
}
