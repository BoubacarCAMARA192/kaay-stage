import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { Badge, statusTone } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { db } from "@/lib/db";
import { formatDate, formatNumber } from "@/lib/format";
import { getCurrentUser } from "@/server/auth/session";
import { getPlatformStats } from "@/server/offers/queries";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "nav" });
  return { title: t("dashboard") };
}

export default async function DashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const t = await getTranslations("nav");
  const ts = await getTranslations("student");
  const tco = await getTranslations("company");
  const ta = await getTranslations("admin");

  if (user.role === "ADMIN") {
    const stats = await getPlatformStats();
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold text-slate-900">{ta("title")}</h1>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [ta("totalUsers"), stats.totalUsers],
            [ta("totalCompanies"), stats.totalCompanies],
            [ta("totalOffers"), stats.totalOffers],
            [ta("totalApplications"), stats.totalApplications],
          ].map(([label, value]) => (
            <Card key={String(label)}>
              <p className="text-2xl font-bold text-emerald-800">
                {formatNumber(Number(value), locale)}
              </p>
              <p className="text-sm text-slate-600">{label}</p>
            </Card>
          ))}
        </div>
        <Link href="/admin" className={buttonVariants()}>
          {t("admin")} →
        </Link>
      </div>
    );
  }

  if (user.role === "COMPANY") {
    const company = await db.company.findUnique({
      where: { userId: user.id },
      include: {
        _count: { select: { offers: true } },
        offers: {
          orderBy: { createdAt: "desc" },
          take: 5,
          include: { _count: { select: { applications: true } }, city: true, country: true },
        },
      },
    });

    if (!company) redirect(`/${locale}/profile`);

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-3xl font-bold text-slate-900">{tco("title")}</h1>
            <p className="text-slate-600">{company.name}</p>
          </div>
          <Badge tone={company.verificationStatus === "VERIFIED" ? "green" : "amber"}>
            {company.verificationStatus === "VERIFIED"
              ? tco("verified")
              : company.verificationStatus === "REJECTED"
                ? tco("rejected")
                : tco("pending")}
          </Badge>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Card>
            <p className="text-2xl font-bold text-emerald-800">{company._count.offers}</p>
            <p className="text-sm text-slate-600">{tco("myOffers")}</p>
          </Card>
          <Card>
            <p className="text-2xl font-bold text-emerald-800">
              {company.offers.reduce((sum, offer) => sum + offer._count.applications, 0)}
            </p>
            <p className="text-sm text-slate-600">{tco("candidates")}</p>
          </Card>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link href="/company/offers/new" className={buttonVariants()}>
            {tco("postOffer")}
          </Link>
          <Link href="/company/offers" className={buttonVariants({ variant: "outline" })}>
            {tco("myOffers")}
          </Link>
          <Link href="/company/candidates" className={buttonVariants({ variant: "outline" })}>
            {tco("candidates")}
          </Link>
        </div>

        <Card>
          <h2 className="mb-3 text-lg font-semibold text-slate-900">{tco("myOffers")}</h2>
          {company.offers.length === 0 ? (
            <p className="text-sm text-slate-500">—</p>
          ) : (
            <ul className="divide-y divide-slate-100">
              {company.offers.map((offer) => (
                <li key={offer.id} className="flex items-center justify-between gap-3 py-3">
                  <div>
                    <Link
                      href={`/company/offers/${offer.id}/edit`}
                      className="font-medium text-slate-900 hover:text-emerald-800"
                    >
                      {offer.title}
                    </Link>
                    <p className="text-xs text-slate-500">
                      {offer._count.applications} candidature(s) ·{" "}
                      {formatDate(offer.createdAt, locale)}
                    </p>
                  </div>
                  <Badge tone={statusTone[offer.status]}>{offer.status}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    );
  }

  const student = await db.student.findUnique({
    where: { userId: user.id },
    include: {
      _count: { select: { applications: true, favorites: true } },
      applications: {
        orderBy: { createdAt: "desc" },
        take: 5,
        include: {
          offer: { include: { company: true } },
        },
      },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">{ts("title")}</h1>
        <p className="text-slate-600">
          {student?.firstName} {student?.lastName}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <p className="text-2xl font-bold text-emerald-800">
            {student?._count.applications ?? 0}
          </p>
          <p className="text-sm text-slate-600">{t("applications")}</p>
        </Card>
        <Card>
          <p className="text-2xl font-bold text-emerald-800">
            {student?._count.favorites ?? 0}
          </p>
          <p className="text-sm text-slate-600">{t("favorites")}</p>
        </Card>
        <Card>
          <p className="text-sm font-semibold text-slate-900">{student?.cvDocumentId ? "OK" : "—"}</p>
          <p className="text-sm text-slate-600">{ts("cv")}</p>
        </Card>
        <Card>
          <p className="text-sm font-semibold text-slate-900">{student?.level ?? "—"}</p>
          <p className="text-sm text-slate-600">{ts("level")}</p>
        </Card>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link href="/offers" className={buttonVariants()}>
          {t("offers")}
        </Link>
        <Link href="/applications" className={buttonVariants({ variant: "outline" })}>
          {t("applications")}
        </Link>
        <Link href="/profile" className={buttonVariants({ variant: "outline" })}>
          {ts("profile")}
        </Link>
      </div>

      <Card>
        <h2 className="mb-3 text-lg font-semibold text-slate-900">{t("applications")}</h2>
        {!student || student.applications.length === 0 ? (
          <p className="text-sm text-slate-500">{t("applications")} —</p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {student.applications.map((application) => (
              <li key={application.id} className="flex items-center justify-between gap-3 py-3">
                <div>
                  <p className="font-medium text-slate-900">{application.offer.title}</p>
                  <p className="text-xs text-slate-500">{application.offer.company.name}</p>
                </div>
                <Badge tone={statusTone[application.status]}>{application.status}</Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}
