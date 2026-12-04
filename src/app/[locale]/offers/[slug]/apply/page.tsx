import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect, notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { ApplyForm } from "@/components/apply-form";
import { Card } from "@/components/ui/card";
import { formatDate } from "@/lib/format";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/server/auth/session";
import { getPublishedOfferBySlug } from "@/server/offers/queries";

export default async function ApplyPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("apply");
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  if (user.role !== "STUDENT") redirect(`/${locale}/dashboard`);

  const offer = await getPublishedOfferBySlug(slug);
  if (!offer) notFound();
  if (offer.sourcePlatform !== "kaay") redirect(`/${locale}/offers/${offer.slug}`);

  const student = await db.student.findUnique({ where: { userId: user.id } });
  if (!student) redirect(`/${locale}/profile`);

  const existing = await db.application.findUnique({
    where: { offerId_studentId: { offerId: offer.id, studentId: student.id } },
  });
  if (existing) redirect(`/${locale}/offers/${offer.slug}`);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          href={`/offers/${offer.slug}`}
          className="text-sm text-emerald-700 hover:text-emerald-900"
        >
          ← {offer.title}
        </Link>
        <h1 className="mt-2 text-3xl font-bold text-slate-900">{t("title")}</h1>
        <p className="text-slate-600">{t("intro")}</p>
      </div>

      <Card>
        <h2 className="text-lg font-semibold text-slate-900">{offer.title}</h2>
        <p className="text-sm text-slate-600">
          {offer.company.name} · {offer.city?.name ?? offer.locationText ?? "—"},{" "}
          {offer.country.name}
        </p>
        <p className="mt-2 text-xs text-slate-500">
          {t("cv")}: PDF · Date limite : {formatDate(offer.deadline, locale)}
        </p>
      </Card>

      <Card>
        <h2 className="mb-4 text-lg font-semibold text-slate-900">{t("profile")}</h2>
        <dl className="mb-6 grid gap-3 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs uppercase tracking-wide text-slate-500">Nom</dt>
            <dd className="font-medium text-slate-900">
              {student.firstName} {student.lastName}
            </dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-slate-500">E-mail</dt>
            <dd className="font-medium text-slate-900">{user.email}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-slate-500">Formation</dt>
            <dd className="font-medium text-slate-900">{student.formation ?? "—"}</dd>
          </div>
          <div>
            <dt className="text-xs uppercase tracking-wide text-slate-500">Niveau</dt>
            <dd className="font-medium text-slate-900">{student.level}</dd>
          </div>
        </dl>

        <ApplyForm
          locale={locale}
          offerId={offer.id}
          hasCv={Boolean(student.cvDocumentId)}
          hasCoverLetter={Boolean(student.coverLetterDocumentId)}
        />
      </Card>
    </div>
  );
}
