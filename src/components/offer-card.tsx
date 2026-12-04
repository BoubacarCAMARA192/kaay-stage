import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { formatDate, formatMoney } from "@/lib/format";
import type { OfferListItem } from "@/server/offers/queries";
import { Badge } from "@/components/ui/badge";
import { stripHtml } from "@/server/aggregation/html";

export async function OfferCard({
  offer,
  locale,
}: {
  offer: OfferListItem;
  locale: string;
}) {
  const t = await getTranslations("offers");
  const td = await getTranslations("offerDetail");

  return (
    <article className="flex h-full flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="mb-3 flex items-start justify-between gap-3">
        <div>
          <Link
            href={`/companies/${offer.company.id}`}
            className="text-xs font-medium uppercase tracking-wide text-emerald-700 hover:text-emerald-900"
          >
            {offer.company.name}
          </Link>
          <h2 className="mt-1 text-lg font-semibold leading-snug text-slate-900">
            <Link href={`/offers/${offer.slug}`} className="hover:text-emerald-800">
              {offer.title}
            </Link>
          </h2>
        </div>
        {offer.paid ? <Badge tone="green">{td("paid")}</Badge> : null}
      </div>

      <p className="line-clamp-3 text-sm text-slate-600">
        {stripHtml(offer.description).slice(0, 220)}
        {stripHtml(offer.description).length > 220 ? "…" : ""}
      </p>

      <dl className="mt-4 grid grid-cols-2 gap-2 text-xs text-slate-600">
        <div>
          <dt className="font-medium text-slate-500">{t("location")}</dt>
          <dd>
            {offer.city?.name ?? offer.locationText ?? "—"}, {offer.country.name}
          </dd>
        </div>
        <div>
          <dt className="font-medium text-slate-500">{td("duration")}</dt>
          <dd>{offer.duration}</dd>
        </div>
        <div>
          <dt className="font-medium text-slate-500">{t("deadline")}</dt>
          <dd>{formatDate(offer.deadline, locale)}</dd>
        </div>
        <div>
          <dt className="font-medium text-slate-500">{td("salary")}</dt>
          <dd>
            {offer.paid
              ? formatMoney(offer.salaryAmount, offer.salaryCurrency, locale)
              : td("notPaid")}
          </dd>
        </div>
      </dl>

      <div className="mt-auto flex items-center justify-between gap-3 pt-4">
        <Badge tone="neutral">
          {offer.type === "ONSITE"
            ? t("onsite")
            : offer.type === "REMOTE"
              ? t("remote")
              : t("hybrid")}
        </Badge>
        <div className="flex flex-col items-end gap-1">
          <Link
            href={`/offers/${offer.slug}`}
            className="text-sm font-semibold text-emerald-700 hover:text-emerald-900"
          >
            {t("viewDetails")} →
          </Link>
          {offer.sourcePlatform !== "kaay" && offer.sourceUrl ? (
            <a
              href={offer.sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-semibold text-slate-500 hover:text-emerald-800"
            >
              {td("externalApply")} ↗
            </a>
          ) : null}
        </div>
      </div>
    </article>
  );
}
