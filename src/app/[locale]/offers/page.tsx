import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { OfferCard } from "@/components/offer-card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { getCountries, getDomains, listPublishedOffers } from "@/server/offers/queries";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string {
  return typeof value === "string" ? value : Array.isArray(value) ? value[0] ?? "" : "";
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "offers" });
  return { title: t("title"), description: t("subtitle") };
}

export default async function OffersPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: SearchParams;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const sp = await searchParams;

  const filters = {
    q: first(sp.q),
    domain: first(sp.domain),
    country: first(sp.country),
    city: first(sp.city),
    type: first(sp.type),
    level: first(sp.level),
    paid: first(sp.paid),
    durationWeeks: first(sp.durationWeeks),
    publishedSince: first(sp.publishedSince),
    sort: first(sp.sort) || "recent",
    page: first(sp.page) || "1",
  };

  const t = await getTranslations("offers");
  const tc = await getTranslations("common");
  const [result, countries, domains] = await Promise.all([
    listPublishedOffers(filters),
    getCountries(),
    getDomains(),
  ]);

  const query = {
    q: filters.q,
    domain: filters.domain,
    country: filters.country,
    city: filters.city,
    type: filters.type,
    level: filters.level,
    paid: filters.paid,
    durationWeeks: filters.durationWeeks,
    publishedSince: filters.publishedSince,
    sort: filters.sort,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          {t("title")}
        </h1>
        <p className="mt-1 text-slate-600">{t("subtitle")}</p>
      </div>

      <form
        method="get"
        className="grid gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:grid-cols-4"
      >
        <div className="md:col-span-2">
          <label htmlFor="q" className="mb-1 block text-xs font-medium text-slate-600">
            {t("keyword")}
          </label>
          <Input id="q" name="q" defaultValue={filters.q} placeholder={t("keyword")} />
        </div>
        <div>
          <label htmlFor="country" className="mb-1 block text-xs font-medium text-slate-600">
            {t("country")}
          </label>
          <Select id="country" name="country" defaultValue={filters.country}>
            <option value="">{t("all")}</option>
            {countries.map((country) => (
              <option key={country.id} value={country.iso2}>
                {country.name}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label htmlFor="city" className="mb-1 block text-xs font-medium text-slate-600">
            {t("city")}
          </label>
          <Input id="city" name="city" defaultValue={filters.city} />
        </div>
        <div>
          <label htmlFor="domain" className="mb-1 block text-xs font-medium text-slate-600">
            {t("domain")}
          </label>
          <Select id="domain" name="domain" defaultValue={filters.domain}>
            <option value="">{t("all")}</option>
            {domains.map((domain) => (
              <option key={domain} value={domain}>
                {domain}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <label htmlFor="type" className="mb-1 block text-xs font-medium text-slate-600">
            {t("type")}
          </label>
          <Select id="type" name="type" defaultValue={filters.type}>
            <option value="">{t("all")}</option>
            <option value="ONSITE">{t("onsite")}</option>
            <option value="REMOTE">{t("remote")}</option>
            <option value="HYBRID">{t("hybrid")}</option>
          </Select>
        </div>
        <div>
          <label htmlFor="level" className="mb-1 block text-xs font-medium text-slate-600">
            {t("level")}
          </label>
          <Select id="level" name="level" defaultValue={filters.level}>
            <option value="">{t("all")}</option>
            <option value="HIGH_SCHOOL">Lycée</option>
            <option value="BACHELOR">Licence</option>
            <option value="MASTER">Master</option>
            <option value="ENGINEERING">Ingénierie</option>
            <option value="PHD">Doctorat</option>
            <option value="OTHER">Autre</option>
          </Select>
        </div>
        <div>
          <label htmlFor="paid" className="mb-1 block text-xs font-medium text-slate-600">
            {t("paid")}
          </label>
          <Select id="paid" name="paid" defaultValue={filters.paid}>
            <option value="">{t("all")}</option>
            <option value="true">{t("paid")}</option>
            <option value="false">{t("unpaid")}</option>
          </Select>
        </div>
        <div>
          <label htmlFor="durationWeeks" className="mb-1 block text-xs font-medium text-slate-600">
            {t("duration")} (≤)
          </label>
          <Input
            id="durationWeeks"
            name="durationWeeks"
            type="number"
            min={1}
            defaultValue={filters.durationWeeks}
            placeholder="12"
          />
        </div>
        <div>
          <label htmlFor="publishedSince" className="mb-1 block text-xs font-medium text-slate-600">
            {t("publishedSince")}
          </label>
          <Select id="publishedSince" name="publishedSince" defaultValue={filters.publishedSince}>
            <option value="">{t("all")}</option>
            <option value="7">7 jours</option>
            <option value="30">30 jours</option>
            <option value="90">90 jours</option>
          </Select>
        </div>
        <div>
          <label htmlFor="sort" className="mb-1 block text-xs font-medium text-slate-600">
            {t("sort")}
          </label>
          <Select id="sort" name="sort" defaultValue={filters.sort}>
            <option value="recent">{t("sortRecent")}</option>
            <option value="deadline">{t("sortDeadline")}</option>
          </Select>
        </div>
        <div className="flex items-end">
          <Button type="submit" className="w-full">
            {tc("search")}
          </Button>
        </div>
      </form>

      <div className="flex items-center justify-between">
        <p className="text-sm text-slate-600">
          {result.total} {t("title").toLowerCase()}
        </p>
        {result.page > 1 ? <Badge tone="neutral">{t("page")} {result.page}</Badge> : null}
      </div>

      {result.items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-slate-500">
          {t("noResults")}
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {result.items.map((offer) => (
            <OfferCard key={offer.id} offer={offer} locale={locale} />
          ))}
        </div>
      )}

      {result.pageCount > 1 ? (
        <nav className="flex items-center justify-center gap-2" aria-label="Pagination">
          {Array.from({ length: result.pageCount }, (_, i) => i + 1).map((page) => (
            <Link
              key={page}
              href={{ pathname: "/offers", query: { ...query, page: String(page) } }}
              className={
                page === result.page
                  ? "rounded-md bg-emerald-700 px-3 py-1.5 text-sm font-semibold text-white"
                  : "rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
              }
            >
              {page}
            </Link>
          ))}
        </nav>
      ) : null}
    </div>
  );
}
