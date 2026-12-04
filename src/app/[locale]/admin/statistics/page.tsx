import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Card } from "@/components/ui/card";
import { db } from "@/lib/db";
import { formatNumber } from "@/lib/format";
import { getPlatformStats } from "@/server/offers/queries";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin" });
  return { title: t("statistics") };
}

export default async function AdminStatisticsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("admin");

  const stats = await getPlatformStats();
  const [byCountry, byStatus, byType] = await Promise.all([
    db.offer.groupBy({
      by: ["countryId"],
      where: { status: "PUBLISHED" },
      _count: { _all: true },
      orderBy: { _count: { countryId: "desc" } },
      take: 10,
    }),
    db.application.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
    db.offer.groupBy({
      by: ["type"],
      where: { status: "PUBLISHED" },
      _count: { _all: true },
    }),
  ]);

  const countries = await db.country.findMany({
    where: { id: { in: byCountry.map((row) => row.countryId) } },
  });
  const countryName = new Map(countries.map((country) => [country.id, country.name]));

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">{t("statistics")}</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          [t("totalUsers"), stats.totalUsers],
          [t("totalCompanies"), stats.totalCompanies],
          [t("totalApplications"), stats.totalApplications],
          [t("publishedOffers"), stats.publishedOffers],
        ].map(([label, value]) => (
          <Card key={String(label)}>
            <p className="text-2xl font-bold text-emerald-800">
              {formatNumber(Number(value), locale)}
            </p>
            <p className="text-sm text-slate-600">{label}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <h2 className="mb-3 font-semibold text-slate-900">Offres par pays</h2>
          <ul className="space-y-2 text-sm">
            {byCountry.map((row) => (
              <li key={row.countryId} className="flex justify-between gap-3">
                <span className="text-slate-600">
                  {countryName.get(row.countryId) ?? row.countryId}
                </span>
                <span className="font-medium text-slate-900">{row._count._all}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="mb-3 font-semibold text-slate-900">Candidatures par statut</h2>
          <ul className="space-y-2 text-sm">
            {byStatus.map((row) => (
              <li key={row.status} className="flex justify-between gap-3">
                <span className="text-slate-600">{row.status}</span>
                <span className="font-medium text-slate-900">{row._count._all}</span>
              </li>
            ))}
          </ul>
        </Card>
        <Card>
          <h2 className="mb-3 font-semibold text-slate-900">Offres par type</h2>
          <ul className="space-y-2 text-sm">
            {byType.map((row) => (
              <li key={row.type} className="flex justify-between gap-3">
                <span className="text-slate-600">{row.type}</span>
                <span className="font-medium text-slate-900">{row._count._all}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
