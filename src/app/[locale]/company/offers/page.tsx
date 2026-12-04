import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { Badge, statusTone } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { getCurrentUser } from "@/server/auth/session";
import { closeOfferAction } from "@/server/company/actions";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "company" });
  return { title: t("myOffers") };
}

export default async function CompanyOffersPage({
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
  const to = await getTranslations("offerStatus");
  const company = await db.company.findUnique({ where: { userId: user.id } });
  if (!company) redirect(`/${locale}/dashboard`);

  const offers = await db.offer.findMany({
    where: { companyId: company.id },
    orderBy: { createdAt: "desc" },
    include: {
      _count: { select: { applications: true } },
      country: true,
      city: true,
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-3xl font-bold text-slate-900">{t("myOffers")}</h1>
          <p className="text-slate-600">{company.name}</p>
        </div>
        <Link href="/company/offers/new" className={buttonVariants()}>
          {t("newOffer")}
        </Link>
      </div>

      {company.verificationStatus !== "VERIFIED" ? (
        <Card className="border-amber-200 bg-amber-50">
          <p className="text-sm text-amber-900">
            {t("pending")} — {t("verification")}
          </p>
        </Card>
      ) : null}

      {offers.length === 0 ? (
        <Card>
          <p className="text-sm text-slate-500">{t("myOffers")} —</p>
        </Card>
      ) : (
        <div className="space-y-3">
          {offers.map((offer) => (
            <Card key={offer.id} className="flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-semibold text-slate-900">{offer.title}</h2>
                  <Badge tone={statusTone[offer.status]}>{to(offer.status)}</Badge>
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {offer.city?.name ?? offer.locationText ?? "—"}, {offer.country.name} ·{" "}
                  {offer._count.applications} candidature(s) ·{" "}
                  {formatDate(offer.deadline, locale)}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href={`/company/offers/${offer.id}/edit`}
                  className={buttonVariants({ variant: "outline", size: "sm" })}
                >
                  {t("editOffer")}
                </Link>
                <Link
                  href={`/company/candidates?offer=${offer.id}`}
                  className={buttonVariants({ variant: "ghost", size: "sm" })}
                >
                  {t("candidates")}
                </Link>
                {offer.status !== "CLOSED" ? (
                  <form action={closeOfferAction}>
                    <input type="hidden" name="offerId" value={offer.id} />
                    <button
                      type="submit"
                      className={buttonVariants({ variant: "ghost", size: "sm" })}
                    >
                      {t("closeOffer")}
                    </button>
                  </form>
                ) : null}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
