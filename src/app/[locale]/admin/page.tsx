import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { formatNumber } from "@/lib/format";
import { db } from "@/lib/db";
import { getPlatformStats } from "@/server/offers/queries";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin" });
  return { title: t("title") };
}

export default async function AdminDashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("admin");

  const [stats, pendingOffers, pendingCompanies, openReports] = await Promise.all([
    getPlatformStats(),
    db.offer.count({ where: { status: "PENDING_REVIEW" } }),
    db.company.count({ where: { verificationStatus: "PENDING" } }),
    db.report.count({ where: { status: { in: ["OPEN", "REVIEWING"] } } }),
  ]);

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">{t("title")}</h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          [t("totalUsers"), stats.totalUsers],
          [t("totalCompanies"), stats.totalCompanies],
          [t("totalOffers"), stats.totalOffers],
          [t("totalApplications"), stats.totalApplications],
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
          <p className="text-2xl font-bold text-amber-700">{pendingOffers}</p>
          <p className="text-sm text-slate-600">{t("offers")} — {t("moderation")}</p>
          <Link
            href="/admin/offers"
            className={buttonVariants({ variant: "outline", size: "sm", className: "mt-3" })}
          >
            {t("offers")}
          </Link>
        </Card>
        <Card>
          <p className="text-2xl font-bold text-amber-700">{pendingCompanies}</p>
          <p className="text-sm text-slate-600">{t("companies")} — {t("verifyCompany")}</p>
          <Link
            href="/admin/companies"
            className={buttonVariants({ variant: "outline", size: "sm", className: "mt-3" })}
          >
            {t("companies")}
          </Link>
        </Card>
        <Card>
          <p className="text-2xl font-bold text-amber-700">{openReports}</p>
          <p className="text-sm text-slate-600">{t("reports")}</p>
          <Link
            href="/admin/reports"
            className={buttonVariants({ variant: "outline", size: "sm", className: "mt-3" })}
          >
            {t("reports")}
          </Link>
        </Card>
      </div>
    </div>
  );
}
