import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { RegisterForm } from "@/components/auth/register-form";
import { Card } from "@/components/ui/card";
import { getCurrentUser } from "@/server/auth/session";
import { getCountries } from "@/server/offers/queries";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth" });
  return { title: t("registerTitle") };
}

export default async function RegisterPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ role?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (user) redirect(`/${locale}/dashboard`);

  const sp = await searchParams;
  const role = sp.role === "company" ? "company" : "student";
  const t = await getTranslations("auth");
  const countries = await getCountries();

  return (
    <div className="mx-auto max-w-xl">
      <Card>
        <h1 className="text-2xl font-bold text-slate-900">{t("registerTitle")}</h1>
        <p className="mb-6 mt-1 text-sm text-slate-600">{t("consent")}</p>
        <RegisterForm locale={locale} role={role} countries={countries} />
      </Card>
    </div>
  );
}
