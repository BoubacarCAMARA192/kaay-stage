"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { routing } from "@/i18n/routing";
import { getCurrentUser } from "@/server/auth/session";
import { FileValidationError, savePdfDocument } from "@/server/storage";
import { createNotification } from "@/server/notifications";
import { sendEmail } from "@/server/email/send-email";
import {
  applicationSentTemplate,
  newApplicationTemplate,
} from "@/server/email/templates";
import type { ApplicationState } from "./state";

function safeLocale(value: FormDataEntryValue | null): string {
  return typeof value === "string" && routing.locales.includes(value as never)
    ? value
    : routing.defaultLocale;
}

function getFile(formData: FormData, key: string): File | null {
  const value = formData.get(key);
  if (value instanceof File && value.size > 0) return value;
  return null;
}

export async function applyToOfferAction(
  _prev: ApplicationState,
  formData: FormData,
): Promise<ApplicationState> {
  const locale = safeLocale(formData.get("locale"));
  const offerId = String(formData.get("offerId") ?? "");
  const coverLetterText = String(formData.get("coverLetterText") ?? "").trim();

  const user = await getCurrentUser();
  if (!user || user.role !== "STUDENT") {
    redirect(`/${locale}/login`);
  }

  const student = await db.student.findUnique({ where: { userId: user.id } });
  if (!student) {
    redirect(`/${locale}/profile`);
  }

  const offer = await db.offer.findFirst({
    where: { id: offerId, status: "PUBLISHED", deadline: { gte: new Date() }, sourcePlatform: "kaay" },
    include: {
      company: { include: { user: true } },
      country: true,
      city: true,
    },
  });

  if (!offer) {
    return { status: "error", message: "offerClosed" };
  }

  const existing = await db.application.findUnique({
    where: {
      offerId_studentId: { offerId: offer.id, studentId: student.id },
    },
  });
  if (existing) {
    return { status: "error", message: "alreadyApplied" };
  }

  try {
    const cvFile = getFile(formData, "cvFile");
    let cvDocumentId = student.cvDocumentId;

    if (cvFile) {
      const saved = await savePdfDocument({ user, kind: "CV", file: cvFile });
      cvDocumentId = saved.id;
      await db.student.update({
        where: { id: student.id },
        data: { cvDocumentId: saved.id },
      });
    }

    if (!cvDocumentId) {
      return { status: "error", message: "cvRequired" };
    }

    let coverLetterDocumentId = student.coverLetterDocumentId;
    const coverLetterFile = getFile(formData, "coverLetterFile");
    if (coverLetterFile) {
      const saved = await savePdfDocument({
        user,
        kind: "COVER_LETTER",
        file: coverLetterFile,
      });
      coverLetterDocumentId = saved.id;
      await db.student.update({
        where: { id: student.id },
        data: { coverLetterDocumentId: saved.id },
      });
    }

    await db.application.create({
      data: {
        offerId: offer.id,
        studentId: student.id,
        cvDocumentId,
        coverLetterDocumentId,
        coverLetterText: coverLetterText || null,
      },
    });

    await createNotification({
      userId: offer.company.userId,
      type: "NEW_APPLICATION",
      title: "Nouvelle candidature",
      body: `${student.firstName} ${student.lastName} a postulé à « ${offer.title} ».`,
      data: { offerId: offer.id },
    });

    await createNotification({
      userId: user.id,
      type: "APPLICATION_SENT",
      title: "Candidature envoyée",
      body: `Votre candidature pour « ${offer.title} » a bien été transmise.`,
      data: { offerId: offer.id },
    });

    const candidateName = `${student.firstName} ${student.lastName}`;
    const [studentTemplate, companyTemplate] = [
      applicationSentTemplate({
        offerTitle: offer.title,
        companyName: offer.company.name,
      }),
      newApplicationTemplate({
        offerTitle: offer.title,
        candidateName,
      }),
    ];

    await Promise.allSettled([
      sendEmail({ to: user.email, ...studentTemplate }),
      offer.company.user?.email
        ? sendEmail({ to: offer.company.user.email, ...companyTemplate })
        : Promise.resolve(),
    ]);

    revalidatePath(`/${locale}/applications`);
    revalidatePath(`/${locale}/offers/${offer.slug}`);
    redirect(`/${locale}/applications?sent=1`);
  } catch (error) {
    if (error instanceof FileValidationError) {
      return { status: "error", message: "pdfError" };
    }
    throw error;
  }
}
