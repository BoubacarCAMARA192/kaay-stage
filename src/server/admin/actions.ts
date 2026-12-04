"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireAdmin } from "@/server/auth/session";
import { createNotification } from "@/server/notifications";

async function revalidateAdmin() {
  revalidatePath("/admin");
  revalidatePath("/admin/users");
  revalidatePath("/admin/companies");
  revalidatePath("/admin/offers");
  revalidatePath("/admin/reports");
  revalidatePath("/admin/statistics");
}

export async function verifyCompanyAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const companyId = String(formData.get("companyId") ?? "");
  const company = await db.company.update({
    where: { id: companyId },
    data: { verificationStatus: "VERIFIED", verifiedAt: new Date() },
    include: { user: true },
  });
  await createNotification({
    userId: company.userId,
    type: "SYSTEM",
    title: "Entreprise vérifiée",
    body: `Votre entreprise « ${company.name} » a été vérifiée.`,
  });
  await revalidateAdmin();
}

export async function rejectCompanyAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const companyId = String(formData.get("companyId") ?? "");
  const company = await db.company.update({
    where: { id: companyId },
    data: { verificationStatus: "REJECTED", verifiedAt: null },
    include: { user: true },
  });
  await createNotification({
    userId: company.userId,
    type: "SYSTEM",
    title: "Vérification refusée",
    body: `La vérification de « ${company.name} » a été refusée.`,
  });
  await revalidateAdmin();
}

export async function approveOfferAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const offerId = String(formData.get("offerId") ?? "");
  const offer = await db.offer.update({
    where: { id: offerId },
    data: { status: "PUBLISHED", publishedAt: new Date(), closedAt: null },
    include: { company: { include: { user: true } } },
  });
  await createNotification({
    userId: offer.company.userId,
    type: "SYSTEM",
    title: "Offre validée",
    body: `Votre offre « ${offer.title} » est publiée.`,
    data: { offerId: offer.id },
  });
  await revalidateAdmin();
  revalidatePath("/");
  revalidatePath("/offers");
}

export async function rejectOfferAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const offerId = String(formData.get("offerId") ?? "");
  const offer = await db.offer.update({
    where: { id: offerId },
    data: { status: "REJECTED" },
    include: { company: { include: { user: true } } },
  });
  await createNotification({
    userId: offer.company.userId,
    type: "SYSTEM",
    title: "Offre refusée",
    body: `Votre offre « ${offer.title} » a été refusée.`,
    data: { offerId: offer.id },
  });
  await revalidateAdmin();
}

export async function deleteOfferAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const offerId = String(formData.get("offerId") ?? "");
  await db.offer.delete({ where: { id: offerId } });
  await revalidateAdmin();
  revalidatePath("/offers");
}

export async function suspendUserAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const userId = String(formData.get("userId") ?? "");
  await db.user.update({
    where: { id: userId },
    data: { status: "SUSPENDED", sessionVersion: { increment: 1 } },
  });
  await revalidateAdmin();
}

export async function reactivateUserAction(formData: FormData): Promise<void> {
  await requireAdmin();
  const userId = String(formData.get("userId") ?? "");
  await db.user.update({
    where: { id: userId },
    data: { status: "ACTIVE" },
  });
  await revalidateAdmin();
}

export async function resolveReportAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const reportId = String(formData.get("reportId") ?? "");
  await db.report.update({
    where: { id: reportId },
    data: {
      status: "RESOLVED",
      resolvedAt: new Date(),
      resolvedById: admin.id,
    },
  });
  await revalidateAdmin();
}

export async function dismissReportAction(formData: FormData): Promise<void> {
  const admin = await requireAdmin();
  const reportId = String(formData.get("reportId") ?? "");
  await db.report.update({
    where: { id: reportId },
    data: {
      status: "DISMISSED",
      resolvedAt: new Date(),
      resolvedById: admin.id,
    },
  });
  await revalidateAdmin();
}
