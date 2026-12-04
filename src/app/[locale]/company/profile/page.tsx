import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { CompanyProfileForm } from "@/components/company/company-profile-form";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/server/auth/session";
import { getCountries } from "@/server/offers/queries";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "company" });
  return { title: t("profile") };
}

export default async function CompanyProfilePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  if (user.role !== "COMPANY") redirect(`/${locale}/dashboard`);

  const t = await getTranslations("company");
  const company = await db.company.findUnique({
    where: { userId: user.id },
    include: { city: true },
  });
  if (!company) redirect(`/${locale}/dashboard`);

  const countries = await getCountries();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-slate-900">{t("profile")}</h1>
        <Badge
          tone={
            company.verificationStatus === "VERIFIED"
              ? "green"
              : company.verificationStatus === "REJECTED"
                ? "red"
                : "amber"
          }
        >
          {company.verificationStatus === "VERIFIED"
            ? t("verified")
            : company.verificationStatus === "REJECTED"
              ? t("rejected")
              : t("pending")}
        </Badge>
      </div>
      <Card>
        <CompanyProfileForm
          company={company}
          countries={countries}
          cityName={company.city?.name ?? ""}
          email={user.email}
        />
      </Card>
    </div>
  );
}
