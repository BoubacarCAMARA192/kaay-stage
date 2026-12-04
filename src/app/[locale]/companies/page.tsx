import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "companies" });
  return { title: t("title") };
}

export default async function CompaniesPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("companies");

  const all = await db.company.findMany({
    orderBy: [{ verificationStatus: "asc" }, { name: "asc" }],
    include: { country: true, city: true, _count: { select: { offers: true } } },
  });

  const senegal = all.filter((c) => c.country?.iso2 === "SN");
  const others = all.filter((c) => c.country?.iso2 !== "SN");

  function renderList(list: typeof all) {
    return (
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {list.map((company) => {
          const location = [company.city?.name, company.country?.name].filter(Boolean).join(", ");
          return (
            <Link key={company.id} href={`/companies/${company.id}`} className="block">
              <Card className="h-full transition-shadow hover:shadow-md">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold text-slate-900">{company.name}</h3>
                  <Badge tone={company.verificationStatus === "VERIFIED" ? "green" : "neutral"}>
                    {company.verificationStatus === "VERIFIED" ? t("verified") : t("pending")}
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-slate-600">{company.industry ?? "—"}</p>
                <p className="mt-1 text-xs text-slate-500">{location || "—"}</p>
                <p className="mt-2 text-xs font-medium text-emerald-700">
                  {company._count.offers} {t("offersCount")}
                </p>
              </Card>
            </Link>
          );
        })}
      </div>
    );
  }

  return (
    <div className="space-y-10">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">{t("title")}</h1>
        <p className="mt-2 text-slate-600">{t("subtitle")}</p>
      </div>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-emerald-900">{t("senegal")}</h2>
        {senegal.length > 0 ? renderList(senegal) : <p className="text-sm text-slate-500">—</p>}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900">{t("international")}</h2>
        {others.length > 0 ? renderList(others) : <p className="text-sm text-slate-500">—</p>}
      </section>
    </div>
  );
}
