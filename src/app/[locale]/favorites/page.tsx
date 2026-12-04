import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { OfferCard } from "@/components/offer-card";
import { Card } from "@/components/ui/card";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/server/auth/session";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "nav" });
  return { title: t("favorites") };
}

export default async function FavoritesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  if (user.role !== "STUDENT") redirect(`/${locale}/dashboard`);

  const t = await getTranslations("nav");
  const student = await db.student.findUnique({ where: { userId: user.id } });

  const favorites = student
    ? await db.favorite.findMany({
        where: { studentId: student.id },
        orderBy: { createdAt: "desc" },
        include: {
          offer: {
            include: {
              company: true,
              country: true,
              city: true,
              _count: { select: { applications: true } },
            },
          },
        },
      })
    : [];

  return (
    <div className="space-y-6">
      <h1 className="text-3xl font-bold text-slate-900">{t("favorites")}</h1>
      {favorites.length === 0 ? (
        <Card>
          <p className="text-sm text-slate-500">{t("favorites")} —</p>
          <Link href="/offers" className="mt-3 inline-block text-sm font-medium text-emerald-700">
            Voir les stages →
          </Link>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {favorites.map((favorite) => (
            <OfferCard key={favorite.id} offer={favorite.offer} locale={locale} />
          ))}
        </div>
      )}
    </div>
  );
}
