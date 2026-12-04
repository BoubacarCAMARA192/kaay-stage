import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import {
  approveOfferAction,
  deleteOfferAction,
  rejectOfferAction,
} from "@/server/admin/actions";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin" });
  return { title: t("offers") };
}

export default async function AdminOffersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("admin");
  const to = await getTranslations("offerStatus");

  const offers = await db.offer.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      company: true,
      country: true,
      city: true,
      _count: { select: { applications: true } },
    },
  });

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold text-slate-900">{t("offers")}</h1>
      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">Offre</th>
              <th className="px-4 py-3">Entreprise</th>
              <th className="px-4 py-3">Statut</th>
              <th className="px-4 py-3">Candidatures</th>
              <th className="px-4 py-3">Date limite</th>
              <th className="px-4 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {offers.map((offer) => (
              <tr key={offer.id}>
                <td className="px-4 py-3">
                  <Link
                    href={`/offers/${offer.slug}`}
                    className="font-medium text-slate-900 hover:text-emerald-800"
                  >
                    {offer.title}
                  </Link>
                  <p className="text-xs text-slate-500">
                    {offer.city?.name ?? offer.locationText ?? "—"}, {offer.country.name}
                  </p>
                </td>
                <td className="px-4 py-3 text-slate-600">{offer.company.name}</td>
                <td className="px-4 py-3">
                  <Badge tone={statusTone[offer.status]}>{to(offer.status)}</Badge>
                </td>
                <td className="px-4 py-3 text-slate-600">{offer._count.applications}</td>
                <td className="px-4 py-3 text-slate-600">
                  {formatDate(offer.deadline, locale)}
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    {offer.status !== "PUBLISHED" ? (
                      <form action={approveOfferAction}>
                        <input type="hidden" name="offerId" value={offer.id} />
                        <Button type="submit" size="sm">
                          {t("approveOffer")}
                        </Button>
                      </form>
                    ) : null}
                    {offer.status !== "REJECTED" ? (
                      <form action={rejectOfferAction}>
                        <input type="hidden" name="offerId" value={offer.id} />
                        <Button type="submit" variant="outline" size="sm">
                          {t("rejectOffer")}
                        </Button>
                      </form>
                    ) : null}
                    <form action={deleteOfferAction}>
                      <input type="hidden" name="offerId" value={offer.id} />
                      <Button type="submit" variant="danger" size="sm">
                        {t("deleteOffer")}
                      </Button>
                    </form>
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
