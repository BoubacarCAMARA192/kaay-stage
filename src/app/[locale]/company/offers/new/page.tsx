import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { OfferForm } from "@/components/company/offer-form";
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
  return { title: t("newOffer") };
}

export default async function NewOfferPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  if (user.role !== "COMPANY") redirect(`/${locale}/dashboard`);

  const company = await db.company.findUnique({
    where: { userId: user.id },
    include: { city: true },
  });
  if (!company) redirect(`/${locale}/dashboard`);

  const t = await getTranslations("company");
  const countries = await getCountries();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/company/offers" className="text-sm text-emerald-700">
        ← {t("myOffers")}
      </Link>
      <h1 className="text-3xl font-bold text-slate-900">{t("newOffer")}</h1>
      <Card>
        <OfferForm
          locale={locale}
          countries={countries}
          cityName={company.city?.name ?? ""}
        />
      </Card>
    </div>
  );
}
