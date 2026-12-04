"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { uniqueSlug } from "@/lib/slug";
import { requireCompany } from "@/server/auth/session";
import { createNotification } from "@/server/notifications";
import { sendEmail } from "@/server/email/send-email";
import { statusChangedTemplate } from "@/server/email/templates";
import { resolveCity } from "@/server/geo";
import { updateCompanyProfileSchema } from "@/server/student/schemas";
import { candidateStatusSchema, offerSchema } from "./schemas";
import type { CompanyState } from "./state";
import type { ApplicationStatus, StudyLevel, WorkType } from "@/generated/prisma/client";

function optional(value: FormDataEntryValue | null): string | undefined {
  return typeof value === "string" && value.trim() ? value.trim() : undefined;
}

async function getCompanyForUser(userId: string) {
  const company = await db.company.findUnique({ where: { userId } });
  if (!company) throw new Error("Company profile missing");
  return company;
}

export async function updateCompanyProfileAction(
  _prev: CompanyState,
  formData: FormData,
): Promise<CompanyState> {
  const user = await requireCompany();
  const company = await getCompanyForUser(user.id);

  const parsed = updateCompanyProfileSchema.safeParse({
    name: formData.get("name"),
    legalName: optional(formData.get("legalName")),
    email: optional(formData.get("email")),
    phone: optional(formData.get("phone")),
    website: optional(formData.get("website")),
    description: optional(formData.get("description")),
    industry: optional(formData.get("industry")),
    size: optional(formData.get("size")),
    countryId: optional(formData.get("countryId")),
    cityName: optional(formData.get("cityName")),
    locations: optional(formData.get("locations")),
    modalities: optional(formData.get("modalities")),
    selectionCriteria: optional(formData.get("selectionCriteria")),
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "validation",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const cityId = await resolveCity(parsed.data.countryId, parsed.data.cityName);

  await db.$transaction([
    db.company.update({
      where: { id: company.id },
      data: {
        name: parsed.data.name,
        legalName: parsed.data.legalName ?? null,
        email: parsed.data.email || null,
        phone: parsed.data.phone ?? null,
        website: parsed.data.website || null,
        description: parsed.data.description ?? null,
        industry: parsed.data.industry ?? null,
        size: parsed.data.size ?? null,
        countryId: parsed.data.countryId ?? null,
        cityId,
        locations: parsed.data.locations ?? null,
        modalities: parsed.data.modalities ?? null,
        selectionCriteria: parsed.data.selectionCriteria ?? null,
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

  revalidatePath("/company/profile");
  revalidatePath("/dashboard");
  return { status: "success", message: "saved" };
}

function parseDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00.000Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

export async function createOfferAction(
  _prev: CompanyState,
  formData: FormData,
): Promise<CompanyState> {
  const user = await requireCompany();
  const company = await getCompanyForUser(user.id);

  const paid = formData.get("paid") === "on";
  const parsed = offerSchema.safeParse({
    title: formData.get("title"),
    domain: formData.get("domain"),
    description: formData.get("description"),
    requiredProfile: optional(formData.get("requiredProfile")),
    countryId: formData.get("countryId"),
    cityName: optional(formData.get("cityName")),
    locationText: optional(formData.get("locationText")),
    duration: formData.get("duration"),
    durationWeeks: optional(formData.get("durationWeeks")),
    startDate: optional(formData.get("startDate")),
    deadline: formData.get("deadline"),
    paid,
    salaryAmount: paid ? optional(formData.get("salaryAmount")) : undefined,
    salaryCurrency: paid ? optional(formData.get("salaryCurrency")) : undefined,
    type: formData.get("type"),
    level: formData.get("level"),
    submitForReview: formData.get("submitForReview") === "on",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "validation",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const submitForReview = parsed.data.submitForReview === true;
  if (submitForReview && company.verificationStatus !== "VERIFIED") {
    return { status: "error", message: "companyNotVerified" };
  }

  const deadline = parseDate(parsed.data.deadline);
  if (!deadline || deadline.getTime() < Date.now()) {
    return {
      status: "error",
      message: "validation",
      fieldErrors: { deadline: ["La date limite doit être dans le futur."] },
    };
  }

  const country = await db.country.findUnique({ where: { id: parsed.data.countryId } });
  if (!country) {
    return {
      status: "error",
      message: "validation",
      fieldErrors: { countryId: ["Pays invalide."] },
    };
  }

  const cityId = await resolveCity(parsed.data.countryId, parsed.data.cityName);

  await db.offer.create({
    data: {
      companyId: company.id,
      title: parsed.data.title,
      slug: uniqueSlug(parsed.data.title),
      domain: parsed.data.domain,
      description: parsed.data.description,
      requiredProfile: parsed.data.requiredProfile ?? null,
      countryId: parsed.data.countryId,
      cityId,
      locationText: parsed.data.locationText ?? null,
      duration: parsed.data.duration,
      durationWeeks: parsed.data.durationWeeks ?? null,
      startDate: parseDate(parsed.data.startDate),
      deadline,
      paid,
      salaryAmount: paid ? parsed.data.salaryAmount ?? null : null,
      salaryCurrency: paid ? parsed.data.salaryCurrency ?? country.currencyCode : null,
      type: parsed.data.type as WorkType,
      level: parsed.data.level as StudyLevel,
      status: submitForReview ? "PENDING_REVIEW" : "DRAFT",
    },
  });

  revalidatePath("/company/offers");
  revalidatePath("/dashboard");
  redirect(`/${user.locale}/company/offers`);
}

export async function updateOfferAction(
  _prev: CompanyState,
  formData: FormData,
): Promise<CompanyState> {
  const user = await requireCompany();
  const company = await getCompanyForUser(user.id);
  const offerId = String(formData.get("offerId") ?? "");
  const offer = await db.offer.findFirst({
    where: { id: offerId, companyId: company.id },
  });
  if (!offer) return { status: "error", message: "notFound" };

  const paid = formData.get("paid") === "on";
  const parsed = offerSchema.safeParse({
    title: formData.get("title"),
    domain: formData.get("domain"),
    description: formData.get("description"),
    requiredProfile: optional(formData.get("requiredProfile")),
    countryId: formData.get("countryId"),
    cityName: optional(formData.get("cityName")),
    locationText: optional(formData.get("locationText")),
    duration: formData.get("duration"),
    durationWeeks: optional(formData.get("durationWeeks")),
    startDate: optional(formData.get("startDate")),
    deadline: formData.get("deadline"),
    paid,
    salaryAmount: paid ? optional(formData.get("salaryAmount")) : undefined,
    salaryCurrency: paid ? optional(formData.get("salaryCurrency")) : undefined,
    type: formData.get("type"),
    level: formData.get("level"),
    submitForReview: formData.get("submitForReview") === "on",
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "validation",
      fieldErrors: parsed.error.flatten().fieldErrors as Record<string, string[]>,
    };
  }

  const submitForReview = parsed.data.submitForReview === true;
  if (submitForReview && company.verificationStatus !== "VERIFIED") {
    return { status: "error", message: "companyNotVerified" };
  }

  const deadline = parseDate(parsed.data.deadline);
  if (!deadline || deadline.getTime() < Date.now()) {
    return {
      status: "error",
      message: "validation",
      fieldErrors: { deadline: ["La date limite doit être dans le futur."] },
    };
  }

  const country = await db.country.findUnique({ where: { id: parsed.data.countryId } });
  const cityId = await resolveCity(parsed.data.countryId, parsed.data.cityName);

  await db.offer.update({
    where: { id: offer.id },
    data: {
      title: parsed.data.title,
      domain: parsed.data.domain,
      description: parsed.data.description,
      requiredProfile: parsed.data.requiredProfile ?? null,
      countryId: parsed.data.countryId,
      cityId,
      locationText: parsed.data.locationText ?? null,
      duration: parsed.data.duration,
      durationWeeks: parsed.data.durationWeeks ?? null,
      startDate: parseDate(parsed.data.startDate),
      deadline,
      paid,
      salaryAmount: paid ? parsed.data.salaryAmount ?? null : null,
      salaryCurrency: paid ? parsed.data.salaryCurrency ?? country?.currencyCode ?? null : null,
      type: parsed.data.type as WorkType,
      level: parsed.data.level as StudyLevel,
      status: submitForReview ? "PENDING_REVIEW" : offer.status === "PUBLISHED" ? "PENDING_REVIEW" : offer.status,
    },
  });

  revalidatePath("/company/offers");
  revalidatePath(`/company/offers/${offer.id}/edit`);
  redirect(`/${user.locale}/company/offers`);
}

export async function closeOfferAction(formData: FormData): Promise<void> {
  const user = await requireCompany();
  const company = await getCompanyForUser(user.id);
  const offerId = String(formData.get("offerId") ?? "");
  await db.offer.updateMany({
    where: { id: offerId, companyId: company.id },
    data: { status: "CLOSED", closedAt: new Date() },
  });
  revalidatePath("/company/offers");
}

export async function updateApplicationStatusAction(formData: FormData): Promise<void> {
  const user = await requireCompany();
  const company = await getCompanyForUser(user.id);

  const parsed = candidateStatusSchema.safeParse({
    applicationId: formData.get("applicationId"),
    status: formData.get("status"),
  });
  if (!parsed.success) return;

  const application = await db.application.findFirst({
    where: {
      id: parsed.data.applicationId,
      offer: { companyId: company.id },
    },
    include: {
      offer: true,
      student: { include: { user: true } },
    },
  });
  if (!application) return;

  await db.application.update({
    where: { id: application.id },
    data: { status: parsed.data.status as ApplicationStatus },
  });

  await createNotification({
    userId: application.student.userId,
    type: "APPLICATION_STATUS_CHANGED",
    title: "Statut de candidature mis à jour",
    body: `Votre candidature pour « ${application.offer.title} » est maintenant : ${parsed.data.status}.`,
    data: { offerId: application.offerId, applicationId: application.id },
  });

  const template = statusChangedTemplate({
    offerTitle: application.offer.title,
    status: parsed.data.status,
  });
  await sendEmail({ to: application.student.user.email, ...template });

  revalidatePath("/company/candidates");
  revalidatePath("/applications");
  revalidatePath(`/company/offers/${application.offerId}/edit`);
}
