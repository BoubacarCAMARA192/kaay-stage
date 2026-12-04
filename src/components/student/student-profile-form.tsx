"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { updateStudentProfileAction } from "@/server/student/actions";
import { PhotoUpload } from "@/components/student/photo-upload";
import { initialProfileState } from "@/server/student/state";
import type { Country, Student } from "@/generated/prisma/client";

const levels = [
  ["HIGH_SCHOOL", "Lycée / High school"],
  ["BACHELOR", "Licence / Bachelor"],
  ["MASTER", "Master"],
  ["ENGINEERING", "Ingénierie / Engineering"],
  ["PHD", "Doctorat / PhD"],
  ["OTHER", "Autre / Other"],
] as const;

export function StudentProfileForm({
  student,
  countries,
  cityName,
  email,
}: {
  student: Student;
  countries: Country[];
  cityName: string;
  email: string;
}) {
  const t = useTranslations("student");
  const [state, formAction, pending] = useActionState(
    updateStudentProfileAction,
    initialProfileState,
  );

  return (
    <form action={formAction} className="space-y-5">
      {state.status === "success" ? <Alert tone="success">{t("saved")}</Alert> : null}
      {state.message === "pdfError" ? (
        <Alert tone="error">PDF uniquement, 5 Mo maximum.</Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("firstName")} htmlFor="firstName" error={state.fieldErrors?.firstName?.[0]}>
          <Input id="firstName" name="firstName" defaultValue={student.firstName} required />
        </Field>
        <Field label={t("lastName")} htmlFor="lastName" error={state.fieldErrors?.lastName?.[0]}>
          <Input id="lastName" name="lastName" defaultValue={student.lastName} required />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("phone")} htmlFor="phone">
          <Input id="phone" name="phone" defaultValue={student.phone ?? ""} />
        </Field>
        <Field label={t("email")} htmlFor="email">
          <Input id="email" defaultValue={email} disabled />
        </Field>
      </div>

      <Field label={t("bio")} htmlFor="bio">
        <Textarea id="bio" name="bio" rows={4} defaultValue={student.bio ?? ""} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("formation")} htmlFor="formation">
          <Input id="formation" name="formation" defaultValue={student.formation ?? ""} />
        </Field>
        <Field label={t("filiere")} htmlFor="filiere">
          <Input id="filiere" name="filiere" defaultValue={student.filiere ?? ""} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("level")} htmlFor="level">
          <Select id="level" name="level" defaultValue={student.level}>
            {levels.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>
        <Field label={t("university")} htmlFor="university">
          <Input id="university" name="university" defaultValue={student.university ?? ""} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("graduationYear")} htmlFor="graduationYear">
          <Input
            id="graduationYear"
            name="graduationYear"
            type="number"
            min={1950}
            max={2100}
            defaultValue={student.graduationYear ?? ""}
          />
        </Field>
        <Field label={t("country")} htmlFor="countryId">
          <Select id="countryId" name="countryId" defaultValue={student.countryId ?? ""}>
            <option value="">—</option>
            {countries.map((country) => (
              <option key={country.id} value={country.id}>
                {country.name}
              </option>
            ))}
          </Select>
        </Field>
      </div>

      <Field label={t("city")} htmlFor="cityName">
        <Input id="cityName" name="cityName" defaultValue={cityName} />
      </Field>

      <PhotoUpload currentUrl={student.photoUrl} />

      <Field label={t("photo")} htmlFor="photoUrl">
        <Input id="photoUrl" name="photoUrl" type="url" defaultValue={student.photoUrl ?? ""} />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="LinkedIn" htmlFor="linkedinUrl">
          <Input id="linkedinUrl" name="linkedinUrl" type="url" defaultValue={student.linkedinUrl ?? ""} />
        </Field>
        <Field label="Portfolio" htmlFor="portfolioUrl">
          <Input id="portfolioUrl" name="portfolioUrl" type="url" defaultValue={student.portfolioUrl ?? ""} />
        </Field>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("cv")} htmlFor="cvFile" hint={t("uploadPdf")}>
          <Input id="cvFile" name="cvFile" type="file" accept="application/pdf" />
        </Field>
        <Field label={t("coverLetter")} htmlFor="coverLetterFile" hint={t("uploadPdf")}>
          <Input
            id="coverLetterFile"
            name="coverLetterFile"
            type="file"
            accept="application/pdf"
          />
        </Field>
      </div>

      <div className="flex justify-end border-t border-slate-200 pt-4">
        <Button type="submit" disabled={pending}>
          {pending ? "…" : t("saveProfile")}
        </Button>
      </div>
    </form>
  );
}
