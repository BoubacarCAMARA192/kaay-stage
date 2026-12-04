import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { VerifyEmailForm, ResendVerificationForm } from "@/components/auth/verify-email-forms";
import { Card } from "@/components/ui/card";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth" });
  return { title: t("verifyEmailTitle") };
}

export default async function VerifyEmailPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("auth");
  const sp = await searchParams;
  const token = typeof sp.token === "string" ? sp.token : "";

  return (
    <div className="mx-auto max-w-md">
      <Card>
        <h1 className="text-2xl font-bold text-slate-900">{t("verifyEmailTitle")}</h1>
        <p className="mb-6 mt-1 text-sm text-slate-600">{t("verifyEmailBody")}</p>
        {token ? (
          <VerifyEmailForm locale={locale} token={token} />
        ) : (
          <>
            <ResendVerificationForm locale={locale} />
            <p className="mt-4 text-center text-sm">
              <Link href="/login" className="font-medium text-emerald-700">
                {t("loginTitle")}
              </Link>
            </p>
          </>
        )}
      </Card>
    </div>
  );
}
