import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { OfferCard } from "@/components/offer-card";
import { db } from "@/lib/db";

type Props = { params: Promise<{ locale: string; id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const company = await db.company.findUnique({ where: { id } });
  if (!company) return {};
  return { title: company.name };
}

export default async function CompanyPublicPage({ params }: Props) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("company");

  const company = await db.company.findUnique({
    where: { id },
    include: {
      country: true,
      city: true,
      offers: {
        where: { status: "PUBLISHED", deadline: { gte: new Date() } },
        orderBy: { publishedAt: "desc" },
        include: {
          company: true,
          country: true,
          city: true,
          _count: { select: { applications: true } },
        },
      },
    },
  });

  if (!company) notFound();

  const location =
    [company.city?.name, company.country?.name].filter(Boolean).join(", ") || null;

  return (
    <div className="space-y-8">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-emerald-700">
          {company.industry ?? t("name")}
        </p>
        <h1 className="mt-1 text-3xl font-bold tracking-tight text-slate-900">{company.name}</h1>
        <div className="mt-3 flex flex-wrap gap-2">
          <Badge tone={company.verificationStatus === "VERIFIED" ? "green" : "neutral"}>
            {company.verificationStatus === "VERIFIED" ? t("verified") : t("pending")}
          </Badge>
          {company.size ? <Badge tone="neutral">{company.size}</Badge> : null}
          {location ? <Badge tone="neutral">{location}</Badge> : null}
        </div>
        {company.description ? (
          <p className="mt-4 whitespace-pre-line text-slate-700">{company.description}</p>
        ) : null}
        {company.website ? (
          <a
            href={company.website}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-block text-sm font-medium text-emerald-700 hover:text-emerald-900"
          >
            {company.website}
          </a>
        ) : null}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            {t("locations")}
          </h2>
          <p className="mt-2 whitespace-pre-line text-sm text-slate-700">
            {company.locations ?? location ?? "—"}
          </p>
        </Card>
        <Card>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            {t("modalities")}
          </h2>
          <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{company.modalities ?? "—"}</p>
        </Card>
        <Card>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
            {t("selectionCriteria")}
          </h2>
          <p className="mt-2 whitespace-pre-line text-sm text-slate-700">
            {company.selectionCriteria ?? "—"}
          </p>
        </Card>
      </div>

      <section>
        <h2 className="mb-4 text-xl font-bold text-slate-900">{t("myOffers")}</h2>
        {company.offers.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {company.offers.map((offer) => (
              <OfferCard key={offer.id} offer={offer} locale={locale} />
            ))}
          </div>
        ) : (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            —
          </p>
        )}
      </section>

      <Link href="/offers" className="inline-block text-sm text-emerald-700 hover:text-emerald-900">
        ←
      </Link>
    </div>
  );
}
