import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { Alert } from "@/components/ui/alert";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { OfferCard } from "@/components/offer-card";
import { formatDate, formatMoney } from "@/lib/format";
import { stripHtml } from "@/server/aggregation/html";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/server/auth/session";
import {
  getPublishedOfferBySlug,
  getSimilarPublishedOffers,
} from "@/server/offers/queries";
import { toggleFavoriteAction } from "@/server/favorites/actions";
import { createReportAction } from "@/server/reports/actions";

type Props = {
  params: Promise<{ locale: string; slug: string }>;
  searchParams: Promise<{ reported?: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, slug } = await params;
  const offer = await getPublishedOfferBySlug(slug);
  if (!offer) return {};
  return {
    title: `${offer.title} — ${offer.company.name}`,
    description: stripHtml(offer.description).slice(0, 160),
    alternates: {
      canonical: `/${locale}/offers/${offer.slug}`,
    },
    openGraph: {
      title: `${offer.title} — ${offer.company.name}`,
      description: offer.description.slice(0, 160),
      type: "article",
    },
  };
}

export default async function OfferDetailPage({ params, searchParams }: Props) {
  const { locale, slug } = await params;
  const query = await searchParams;
  setRequestLocale(locale);

  const offer = await getPublishedOfferBySlug(slug);
  if (!offer) notFound();

  const [t, to, tc, user, similar] = await Promise.all([
    getTranslations("offerDetail"),
    getTranslations("offers"),
    getTranslations("common"),
    getCurrentUser(),
    getSimilarPublishedOffers({
      offerId: offer.id,
      domain: offer.domain,
      countryId: offer.countryId,
    }),
  ]);

  const isExternal = offer.sourcePlatform !== "kaay" && Boolean(offer.sourceUrl);

  const student =
    user?.role === "STUDENT"
      ? await db.student.findUnique({ where: { userId: user.id } })
      : null;

  const [application, favorite] = student
    ? await Promise.all([
        db.application.findUnique({
          where: {
            offerId_studentId: { offerId: offer.id, studentId: student.id },
          },
        }),
        db.favorite.findUnique({
          where: {
            studentId_offerId: { offerId: offer.id, studentId: student.id },
          },
        }),
      ])
    : [null, null];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: offer.title,
    description: offer.description,
    datePosted: (offer.publishedAt ?? offer.createdAt).toISOString(),
    validThrough: offer.deadline.toISOString(),
    employmentType: "INTERN",
    hiringOrganization: {
      "@type": "Organization",
      name: offer.company.name,
      ...(offer.company.website ? { sameAs: offer.company.website } : {}),
    },
    jobLocation: {
      "@type": "Place",
      address: {
        "@type": "PostalAddress",
        addressLocality: offer.city?.name ?? offer.locationText ?? undefined,
        addressCountry: offer.country.iso2,
      },
    },
    ...(offer.paid && offer.salaryAmount && offer.salaryCurrency
      ? {
          baseSalary: {
            "@type": "MonetaryAmount",
            currency: offer.salaryCurrency,
            value: {
              "@type": "QuantitativeValue",
              value: offer.salaryAmount,
              unitText: "MONTH",
            },
          },
        }
      : {}),
  };

  return (
    <div className="space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
      />

      <Link href="/offers" className="text-sm text-emerald-700 hover:text-emerald-900">
        ← {t("backToOffers")}
      </Link>

      {query.reported === "1" ? (
        <Alert tone="success">{t("reported")}</Alert>
      ) : null}
      {query.reported === "limit" ? (
        <Alert tone="error">{t("reportLimit")}</Alert>
      ) : null}
      {query.reported === "invalid" ? (
        <Alert tone="error">{t("reportInvalid")}</Alert>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,2fr)_minmax(280px,1fr)]">
        <div className="space-y-6">
          <Card>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">
                  {offer.company.name}
                </p>
                <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">
                  {offer.title}
                </h1>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Badge tone={statusTone[offer.status]}>{offer.status}</Badge>
                  <Badge tone="neutral">
                    {offer.type === "ONSITE"
                      ? to("onsite")
                      : offer.type === "REMOTE"
                        ? to("remote")
                        : to("hybrid")}
                  </Badge>
                  <Badge tone={offer.paid ? "green" : "neutral"}>
                    {offer.paid ? t("paid") : t("notPaid")}
                  </Badge>
                  {offer.kind === "JOB" ? <Badge tone="neutral">{t("jobInfo")}</Badge> : null}
                  {isExternal ? <Badge tone="blue">{offer.sourcePlatform}</Badge> : null}
                </div>
              </div>
              <div className="text-end text-sm text-slate-600">
                <p className="font-medium text-slate-500">{t("deadline")}</p>
                <p className="text-base font-semibold text-slate-900">
                  {formatDate(offer.deadline, locale)}
                </p>
              </div>
            </div>

            <dl className="mt-6 grid gap-4 border-t border-slate-200 pt-5 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  {t("duration")}
                </dt>
                <dd className="mt-1 text-sm text-slate-900">{offer.duration}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  {t("startDate")}
                </dt>
                <dd className="mt-1 text-sm text-slate-900">
                  {formatDate(offer.startDate, locale)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  {t("location")}
                </dt>
                <dd className="mt-1 text-sm text-slate-900">
                  {offer.city?.name ?? offer.locationText ?? "—"}, {offer.country.name}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                  {t("salary")}
                </dt>
                <dd className="mt-1 text-sm text-slate-900">
                  {offer.paid
                    ? formatMoney(offer.salaryAmount, offer.salaryCurrency, locale)
                    : t("notPaid")}
                </dd>
              </div>
            </dl>
          </Card>

          <Card>
            <h2 className="text-lg font-semibold text-slate-900">{t("overview")}</h2>
            <div className="prose prose-sm mt-3 max-w-none whitespace-pre-line text-slate-700">
              {stripHtml(offer.description)}
            </div>
            {offer.requiredProfile ? (
              <>
                <h2 className="mt-6 text-lg font-semibold text-slate-900">
                  {t("requiredProfile")}
                </h2>
                <div className="mt-2 whitespace-pre-line text-sm text-slate-700">
                  {stripHtml(offer.requiredProfile)}
                </div>
              </>
            ) : null}
          </Card>

          <Card>
            <h2 className="text-lg font-semibold text-slate-900">{t("aboutCompany")}</h2>
            <p className="mt-2 whitespace-pre-line text-sm text-slate-700">
              {offer.company.description ?? "—"}
            </p>
            {offer.company.website ? (
              <a
                href={offer.company.website}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-block text-sm font-medium text-emerald-700 hover:text-emerald-900"
              >
                {offer.company.website}
              </a>
            ) : null}
          </Card>
        </div>

        <aside className="space-y-4">
          <Card className="sticky top-24">
            {isExternal ? (
              <div className="space-y-2">
                <a
                  href={offer.sourceUrl ?? undefined}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={buttonVariants({ size: "lg", className: "w-full" })}
                >
                  {t("externalApply")}
                </a>
                <p className="text-xs text-slate-500">
                  {t("externalSource")} {offer.sourcePlatform}
                </p>
              </div>
            ) : application ? (
              <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
                {t("alreadyApplied")}
              </p>
            ) : (
              <Link
                href={`/offers/${offer.slug}/apply`}
                className={buttonVariants({ size: "lg", className: "w-full" })}
              >
                {t("apply")}
              </Link>
            )}

            {student ? (
              <form action={toggleFavoriteAction} className="mt-3">
                <input type="hidden" name="locale" value={locale} />
                <input type="hidden" name="offerId" value={offer.id} />
                <input type="hidden" name="returnTo" value={`/${locale}/offers/${offer.slug}`} />
                <button
                  type="submit"
                  className={buttonVariants({ variant: "outline", className: "w-full" })}
                >
                  {favorite ? t("saved") : t("save")}
                </button>
              </form>
            ) : (
              <Link
                href="/login"
                className={buttonVariants({ variant: "outline", className: "mt-3 w-full" })}
              >
                {tc("login")}
              </Link>
            )}

            {user ? (
              <details className="mt-4 border-t border-slate-200 pt-3 text-sm">
                <summary className="cursor-pointer font-medium text-slate-600 hover:text-slate-900">
                  {t("report")}
                </summary>
                <form action={createReportAction} className="mt-3 space-y-2">
                  <input type="hidden" name="locale" value={locale} />
                  <input type="hidden" name="offerId" value={offer.id} />
                  <Textarea
                    name="reason"
                    required
                    minLength={5}
                    maxLength={200}
                    rows={2}
                    placeholder={t("reportReason")}
                    aria-label={t("reportReason")}
                  />
                  <Textarea
                    name="details"
                    maxLength={2000}
                    rows={3}
                    placeholder={t("reportDetails")}
                    aria-label={t("reportDetails")}
                  />
                  <Button type="submit" variant="outline" size="sm" className="w-full">
                    {t("reportSubmit")}
                  </Button>
                </form>
              </details>
            ) : null}

            <p className="mt-4 text-xs text-slate-500">
              {offer._count.applications} candidature(s)
            </p>
          </Card>
        </aside>
      </div>

      {similar.length > 0 ? (
        <section>
          <h2 className="mb-4 text-xl font-bold text-slate-900">{t("similar")}</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {similar.map((item) => (
              <OfferCard
                key={item.id}
                offer={{ ...item, _count: { applications: 0 } }}
                locale={locale}
              />
            ))}
          </div>
        </section>
      ) : null}
    </div>
  );
}
