"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { destroySession, requireStudent } from "@/server/auth/session";
import {
  FileValidationError,
  deleteStoredDocument,
  savePdfDocument,
} from "@/server/storage";
import { resolveCity } from "@/server/geo";
import { updateStudentProfileSchema } from "./schemas";
import type { ProfileState } from "./state";
import type { StudyLevel } from "@/generated/prisma/client";

function optional(value: FormDataEntryValue | null): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

export async function updateStudentProfileAction(
  _prev: ProfileState,
  formData: FormData,
): Promise<ProfileState> {
  const user = await requireStudent();
  const student = await db.student.findUnique({ where: { userId: user.id } });
  if (!student) return { status: "error", message: "forbidden" };

  const graduationYearRaw = optional(formData.get("graduationYear"));

  const parsed = updateStudentProfileSchema.safeParse({
    firstName: formData.get("firstName"),
    lastName: formData.get("lastName"),
    phone: optional(formData.get("phone")),
    bio: optional(formData.get("bio")),
    formation: optional(formData.get("formation")),
    filiere: optional(formData.get("filiere")),
    level: formData.get("level"),
    university: optional(formData.get("university")),
    graduationYear: graduationYearRaw,
    countryId: optional(formData.get("countryId")),
    cityName: optional(formData.get("cityName")),
    linkedinUrl: optional(formData.get("linkedinUrl")),
    portfolioUrl: optional(formData.get("portfolioUrl")),
    photoUrl: optional(formData.get("photoUrl")),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "validation",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  try {
    const cityId = await resolveCity(parsed.data.countryId, parsed.data.cityName);
    let cvDocumentId = student.cvDocumentId;
    let coverLetterDocumentId = student.coverLetterDocumentId;

    const cv = formData.get("cvFile");
    if (cv instanceof File && cv.size > 0) {
      const saved = await savePdfDocument({ user, kind: "CV", file: cv });
      cvDocumentId = saved.id;
    }

    const coverLetter = formData.get("coverLetterFile");
    if (coverLetter instanceof File && coverLetter.size > 0) {
      const saved = await savePdfDocument({
        user,
        kind: "COVER_LETTER",
        file: coverLetter,
      });
      coverLetterDocumentId = saved.id;
    }

    await db.$transaction([
      db.student.update({
        where: { id: student.id },
        data: {
          firstName: parsed.data.firstName,
          lastName: parsed.data.lastName,
          phone: parsed.data.phone ?? null,
          bio: parsed.data.bio ?? null,
          formation: parsed.data.formation ?? null,
          filiere: parsed.data.filiere ?? null,
          level: parsed.data.level as StudyLevel,
          university: parsed.data.university ?? null,
          graduationYear: parsed.data.graduationYear ?? null,
          countryId: parsed.data.countryId ?? null,
          cityId,
          linkedinUrl: parsed.data.linkedinUrl || null,
          portfolioUrl: parsed.data.portfolioUrl || null,
          photoUrl: parsed.data.photoUrl || null,
          cvDocumentId,
          coverLetterDocumentId,
        },
      }),
      db.user.update({
        where: { id: user.id },
        data: {
          phone: parsed.data.phone ?? null,
          countryId: parsed.data.countryId ?? null,
          cityId,
        },
      }),
    ]);

    revalidatePath("/profile");
    revalidatePath("/dashboard");
    return { status: "success", message: "saved" };
  } catch (error) {
    if (error instanceof FileValidationError) {
      return { status: "error", message: "pdfError" };
    }
    throw error;
  }
}

export async function deleteMyAccountAction(formData: FormData): Promise<void> {
  const user = await requireStudent();
  const locale = String(formData.get("locale") ?? "fr");
  const documents = await db.document.findMany({
    where: { userId: user.id },
    select: { storageKey: true },
  });
  await db.user.delete({ where: { id: user.id } });
  await Promise.allSettled(
    documents.map((document) => deleteStoredDocument(document.storageKey)),
  );
  await destroySession();
  redirect(`/${locale}`);
}
