import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import {
  rejectCompanyAction,
  verifyCompanyAction,
} from "@/server/admin/actions";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin" });
  return { title: t("companies") };
}

export default async function AdminCompaniesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("admin");

  const companies = await db.company.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { user: true, _count: { select: { offers: true } } },
  });

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold text-slate-900">{t("companies")}</h1>
      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Entreprise</th>
              <th className="px-4 py-3">E-mail</th>
              <th className="px-4 py-3">Offres</th>
              <th className="px-4 py-3">Vérification</th>
              <th className="px-4 py-3">Inscription</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {companies.map((company) => (
              <tr key={company.id}>
                <td className="px-4 py-3">
                  <p className="font-medium text-slate-900">{company.name}</p>
                  <p className="text-xs text-slate-500">{company.industry ?? "—"}</p>
                </td>
                <td className="px-4 py-3 text-slate-600">{company.user.email}</td>
                <td className="px-4 py-3 text-slate-600">{company._count.offers}</td>
                <td className="px-4 py-3">
                  <Badge tone={statusTone[company.verificationStatus]}>
                    {company.verificationStatus}
                  </Badge>
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {formatDate(company.createdAt, locale)}
                </td>
                <td className="px-4 py-3">
                  <div className="flex gap-2">
                    {company.verificationStatus !== "VERIFIED" ? (
                      <form action={verifyCompanyAction}>
                        <input type="hidden" name="companyId" value={company.id} />
                        <Button type="submit" size="sm">
                          {t("verifyCompany")}
                        </Button>
                      </form>
                    ) : null}
                    {company.verificationStatus !== "REJECTED" ? (
                      <form action={rejectCompanyAction}>
                        <input type="hidden" name="companyId" value={company.id} />
                        <Button type="submit" variant="outline" size="sm">
                          {t("rejectCompany")}
                        </Button>
                      </form>
                    ) : null}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
