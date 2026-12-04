import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { Alert } from "@/components/ui/alert";
import { Badge, statusTone } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { getCurrentUser } from "@/server/auth/session";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "applications" });
  return { title: t("title") };
}

export default async function ApplicationsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ sent?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  if (user.role !== "STUDENT") redirect(`/${locale}/dashboard`);

  const t = await getTranslations("applications");
  const ts = await getTranslations("status");
  const student = await db.student.findUnique({ where: { userId: user.id } });
  const sp = await searchParams;

  const applications = student
    ? await db.application.findMany({
        where: { studentId: student.id },
        orderBy: { createdAt: "desc" },
        include: {
          offer: { include: { company: true, country: true, city: true } },
        },
      })
    : [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">{t("title")}</h1>
        <p className="text-slate-600">
          {t("empty") === "" ? "" : `${applications.length} candidature(s)`}
        </p>
      </div>

      {sp.sent ? <Alert tone="success">Application envoyée avec succès.</Alert> : null}

      {applications.length === 0 ? (
        <Card>
          <p className="text-sm text-slate-500">{t("empty")}</p>
          <Link href="/offers" className="mt-3 inline-block text-sm font-medium text-emerald-700">
            Voir les stages →
          </Link>
        </Card>
      ) : (
        <div className="space-y-3">
          {applications.map((application) => (
            <Card
              key={application.id}
              className="flex flex-wrap items-center justify-between gap-4"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/offers/${application.offer.slug}`}
                    className="font-semibold text-slate-900 hover:text-emerald-800"
                  >
                    {application.offer.title}
                  </Link>
                  <Badge tone={statusTone[application.status]}>
                    {ts(application.status)}
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  {application.offer.company.name} ·{" "}
                  {application.offer.city?.name ?? application.offer.locationText ?? "—"},{" "}
                  {application.offer.country.name}
                </p>
                <p className="text-xs text-slate-500">
                  {t("date")} : {formatDate(application.createdAt, locale)}
                </p>
              </div>
              <div className="flex gap-2">
                {application.cvDocumentId ? (
                  <a
                    href={`/api/documents/${application.cvDocumentId}`}
                    className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    CV
                  </a>
                ) : null}
                {application.coverLetterDocumentId ? (
                  <a
                    href={`/api/documents/${application.coverLetterDocumentId}`}
                    className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
                  >
                    Lettre
                  </a>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
