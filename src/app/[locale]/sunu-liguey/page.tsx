import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { OfferCard } from "@/components/offer-card";
import { Badge } from "@/components/ui/badge";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "sunuLiguey" });
  return { title: t("title"), description: t("subtitle") };
}

export default async function SunuLigueyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("sunuLiguey");

  const now = new Date();
  const since = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const [offers, total, recent] = await Promise.all([
    db.offer.findMany({
      where: { status: "PUBLISHED", deadline: { gte: now } },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      take: 24,
      include: { company: true, country: true, city: true, _count: { select: { applications: true } } },
    }),
    db.offer.count({ where: { status: "PUBLISHED", deadline: { gte: now } } }),
    db.offer.count({
      where: { status: "PUBLISHED", deadline: { gte: now }, createdAt: { gte: since } },
    }),
  ]);

  return (
    <section className="space-y-6">
      <div className="overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-900 via-emerald-800 to-amber-700 px-6 py-10 text-white">
        <p className="text-sm font-semibold uppercase tracking-widest text-amber-200">
          {t("kicker")}
        </p>
        <h1 className="mt-2 text-4xl font-extrabold tracking-tight">Sunu Liguey</h1>
        <p className="mt-2 max-w-2xl text-emerald-50">{t("subtitle")}</p>
        <div className="mt-5 flex flex-wrap gap-3 text-sm">
          <Badge tone="neutral" className="bg-white/15 text-white">
            {total} {t("total")}
          </Badge>
          <Badge tone="neutral" className="bg-white/15 text-white">
            {recent} {t("last24h")}
          </Badge>
        </div>
      </div>

      <p className="text-xs text-slate-500">{t("realtimeNote")}</p>

      {offers.length > 0 ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {offers.map((offer) => (
            <OfferCard key={offer.id} offer={offer} locale={locale} />
          ))}
        </div>
      ) : (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          {t("empty")}
        </p>
      )}
    </section>
  );
}
