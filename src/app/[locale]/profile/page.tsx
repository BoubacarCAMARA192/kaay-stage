import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { StudentProfileForm } from "@/components/student/student-profile-form";
import { DeleteAccountForm } from "@/components/student/delete-account-form";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/server/auth/session";
import { getCountries } from "@/server/offers/queries";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "student" });
  return { title: t("profile") };
}

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  if (user.role === "COMPANY") redirect(`/${locale}/company/profile`);
  if (user.role === "ADMIN") redirect(`/${locale}/admin`);

  const t = await getTranslations("student");
  const student = await db.student.findUnique({
    where: { userId: user.id },
    include: { city: true },
  });
  if (!student) redirect(`/${locale}/dashboard`);

  const countries = await getCountries();

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">{t("profile")}</h1>
      <Card>
        <StudentProfileForm
          student={student}
          countries={countries}
          cityName={student.city?.name ?? ""}
          email={user.email}
        />
      </Card>
      <Card>
        <h2 className="text-lg font-semibold text-slate-900">{t("exportData")}</h2>
        <p className="mt-1 text-sm text-slate-600">
          {t("exportData")} — JSON.
        </p>
        <a
          href="/api/me/export"
          download
          className={buttonVariants({ variant: "outline", size: "sm", className: "mt-3" })}
        >
          {t("exportData")}
        </a>
      </Card>
      <Card>
        <h2 className="text-lg font-semibold text-slate-900">{t("deleteAccount")}</h2>
        <p className="mb-3 mt-1 text-sm text-slate-600">
          {t("deleteAccount")} — action irréversible.
        </p>
        <DeleteAccountForm locale={locale} />
      </Card>
    </div>
  );
}
