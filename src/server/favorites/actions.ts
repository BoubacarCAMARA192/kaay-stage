"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { routing } from "@/i18n/routing";
import { getCurrentUser } from "@/server/auth/session";

function safeLocale(value: FormDataEntryValue | null): string {
  return typeof value === "string" && routing.locales.includes(value as never)
    ? value
    : routing.defaultLocale;
}

export async function toggleFavoriteAction(formData: FormData): Promise<void> {
  const locale = safeLocale(formData.get("locale"));
  const offerId = String(formData.get("offerId") ?? "");
  const returnTo = String(formData.get("returnTo") ?? `/${locale}/offers`);

  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const student = await db.student.findUnique({ where: { userId: user.id } });
  if (!student) {
    return;
  }

  const existing = await db.favorite.findUnique({
    where: { studentId_offerId: { studentId: student.id, offerId } },
  });

  if (existing) {
    await db.favorite.delete({ where: { id: existing.id } });
  } else {
    const offer = await db.offer.findFirst({
      where: { id: offerId, status: "PUBLISHED" },
      select: { id: true },
    });
    if (offer) {
      await db.favorite.create({
        data: { studentId: student.id, offerId: offer.id },
      });
    }
  }

  if (returnTo.startsWith("/")) {
    revalidatePath(returnTo);
  }
  revalidatePath("/favorites");
}
