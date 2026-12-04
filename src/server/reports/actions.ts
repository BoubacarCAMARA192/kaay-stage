"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { routing } from "@/i18n/routing";
import { requireUser } from "@/server/auth/session";
import { checkRateLimit } from "@/server/auth/rate-limit";
import { createNotification } from "@/server/notifications";

function safeLocale(value: FormDataEntryValue | null): string {
  return typeof value === "string" && routing.locales.includes(value as never)
    ? value
    : routing.defaultLocale;
}

export async function createReportAction(formData: FormData): Promise<void> {
  const user = await requireUser();
  const locale = safeLocale(formData.get("locale"));
  const offerId = String(formData.get("offerId") ?? "");
  const reason = String(formData.get("reason") ?? "").trim();
  const details = String(formData.get("details") ?? "").trim();

  const offer = await db.offer.findUnique({
    where: { id: offerId },
    select: { id: true, slug: true, title: true },
  });
  if (!offer) redirect(`/${locale}/offers`);

  const rateLimit = checkRateLimit(`report:${user.id}`, 5, 60 * 60);
  if (!rateLimit.allowed) {
    redirect(`/${locale}/offers/${offer.slug}?reported=limit`);
  }

  if (reason.length < 5 || reason.length > 200) {
    redirect(`/${locale}/offers/${offer.slug}?reported=invalid`);
  }

  const existing = await db.report.findFirst({
    where: {
      reporterId: user.id,
      targetType: "OFFER",
      targetId: offer.id,
      status: "OPEN",
    },
  });

  if (!existing) {
    await db.report.create({
      data: {
        reporterId: user.id,
        targetType: "OFFER",
        targetId: offer.id,
        reason,
        details: details || null,
      },
    });

    const admins = await db.user.findMany({
      where: { role: "ADMIN", status: "ACTIVE" },
      select: { id: true },
    });
    await Promise.all(
      admins.map((admin) =>
        createNotification({
          userId: admin.id,
          type: "SYSTEM",
          title: "Nouveau signalement",
          body: `Une offre a été signalée : « ${offer.title} ».`,
          data: { reportOfferId: offer.id },
        }),
      ),
    );
  }

  revalidatePath(`/${locale}/offers/${offer.slug}`);
  redirect(`/${locale}/offers/${offer.slug}?reported=1`);
}
