import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import {
  dismissReportAction,
  resolveReportAction,
} from "@/server/admin/actions";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin" });
  return { title: t("reports") };
}

export default async function AdminReportsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("admin");

  const reports = await db.report.findMany({
    orderBy: { createdAt: "desc" },
    include: { reporter: true, resolvedBy: true },
    take: 200,
  });

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold text-slate-900">{t("reports")}</h1>
      {reports.length === 0 ? (
        <Card>
          <p className="text-sm text-slate-500">{t("reports")} —</p>
        </Card>
      ) : (
        <div className="space-y-2">
          {reports.map((report) => (
            <Card key={report.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={statusTone[report.status]}>{report.status}</Badge>
                    <p className="font-semibold text-slate-900">{report.reason}</p>
                    <Badge tone="neutral">{report.targetType}</Badge>
                  </div>
                  <p className="mt-1 text-sm text-slate-700">{report.details ?? "—"}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {report.reporter.email} · {formatDateTime(report.createdAt, locale)} · cible :{" "}
                    {report.targetId}
                  </p>
                  {report.resolvedBy ? (
                    <p className="text-xs text-slate-500">
                      Résolu par {report.resolvedBy.email}
                    </p>
                  ) : null}
                </div>
                {report.status !== "RESOLVED" && report.status !== "DISMISSED" ? (
                  <div className="flex gap-2">
                    <form action={resolveReportAction}>
                      <input type="hidden" name="reportId" value={report.id} />
                      <Button type="submit" size="sm">
                        {t("resolveReport")}
                      </Button>
                    </form>
                    <form action={dismissReportAction}>
                      <input type="hidden" name="reportId" value={report.id} />
                      <Button type="submit" variant="outline" size="sm">
                        {t("dismissReport")}
                      </Button>
                    </form>
                  </div>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
