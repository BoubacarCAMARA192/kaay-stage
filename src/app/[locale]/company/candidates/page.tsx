import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Select } from "@/components/ui/select";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { getCurrentUser } from "@/server/auth/session";
import { updateApplicationStatusAction } from "@/server/company/actions";

const statuses = [
  "SENT",
  "IN_REVIEW",
  "PRESELECTED",
  "INTERVIEW",
  "ACCEPTED",
  "REFUSED",
] as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "company" });
  return { title: t("candidates") };
}

export default async function CandidatesPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ offer?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  if (user.role !== "COMPANY") redirect(`/${locale}/dashboard`);

  const t = await getTranslations("company");
  const ts = await getTranslations("status");
  const sp = await searchParams;
  const company = await db.company.findUnique({ where: { userId: user.id } });
  if (!company) redirect(`/${locale}/dashboard`);

  const applications = await db.application.findMany({
    where: {
      offer: {
        companyId: company.id,
        ...(sp.offer ? { id: sp.offer } : {}),
      },
    },
    orderBy: { createdAt: "desc" },
    include: {
      offer: true,
      student: { include: { user: true, city: true, country: true } },
    },
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">{t("candidates")}</h1>
        <p className="text-slate-600">{company.name}</p>
      </div>

      {applications.length === 0 ? (
        <Card>
          <p className="text-sm text-slate-500">{t("candidates")} —</p>
        </Card>
      ) : (
        <div className="space-y-4">
          {applications.map((application) => (
            <Card key={application.id}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg font-semibold text-slate-900">
                      {application.student.firstName} {application.student.lastName}
                    </h2>
                    <Badge tone={statusTone[application.status]}>
                      {ts(application.status)}
                    </Badge>
                  </div>
                  <p className="text-sm text-slate-600">
                    {application.offer.title} · {application.offer.slug}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {application.student.user.email} · {application.student.phone ?? "—"} ·{" "}
                    {application.student.city?.name ?? "—"} ·{" "}
                    {formatDate(application.createdAt, locale)}
                  </p>
                  <p className="mt-2 text-sm text-slate-700">
                    {application.student.formation ?? "—"} ·{" "}
                    {application.student.filiere ?? "—"} · {application.student.level}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {application.cvDocumentId ? (
                    <a
                      href={`/api/documents/${application.cvDocumentId}`}
                      className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {t("downloadCv")}
                    </a>
                  ) : null}
                  {application.coverLetterDocumentId ? (
                    <a
                      href={`/api/documents/${application.coverLetterDocumentId}`}
                      className="rounded-md border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {t("downloadCoverLetter")}
                    </a>
                  ) : null}
                  <a
                    href={`mailto:${application.student.user.email}`}
                    className="rounded-md bg-emerald-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-800"
                  >
                    {t("contact")}
                  </a>
                </div>
              </div>

              {application.coverLetterText ? (
                <details className="mt-4 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">
                  <summary className="cursor-pointer font-medium">Lettre de motivation</summary>
                  <p className="mt-2 whitespace-pre-line">{application.coverLetterText}</p>
                </details>
              ) : null}

              <form
                action={updateApplicationStatusAction}
                className="mt-4 flex flex-wrap items-end gap-3 border-t border-slate-200 pt-4"
              >
                <input type="hidden" name="applicationId" value={application.id} />
                <div>
                  <label
                    htmlFor={`status-${application.id}`}
                    className="mb-1 block text-xs font-medium text-slate-500"
                  >
                    {t("setStatus")}
                  </label>
                  <Select
                    id={`status-${application.id}`}
                    name="status"
                    defaultValue={application.status}
                    className="min-w-48"
                  >
                    {statuses.map((status) => (
                      <option key={status} value={status}>
                        {ts(status)}
                      </option>
                    ))}
                  </Select>
                </div>
                <Button type="submit" size="sm">
                  Enregistrer
                </Button>
              </form>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
