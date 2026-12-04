import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { buttonVariants } from "@/components/ui/button";
import { OfferCard } from "@/components/offer-card";
import { formatNumber } from "@/lib/format";
import { getCountries, getPlatformStats, listPublishedOffers } from "@/server/offers/queries";

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  const t = await getTranslations("home");
  const tc = await getTranslations("common");
  const [recent, stats, countries] = await Promise.all([
    listPublishedOffers({ page: "1" }),
    getPlatformStats(),
    getCountries(),
  ]);

  return (
    <div className="space-y-12">
      <section className="overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-800 via-emerald-700 to-amber-600 px-6 py-12 text-white sm:px-10">
        <p className="text-sm font-semibold uppercase tracking-[0.2em] text-amber-200">
          Kaay Stage · Afrique & International
        </p>
        <h1 className="mt-4 max-w-2xl text-4xl font-bold tracking-tight sm:text-5xl">
          {t("heroTitle")}
        </h1>
        <p className="mt-3 max-w-xl text-lg text-emerald-50">{t("heroSubtitle")}</p>

        <form
          action={`/${locale}/offers`}
          method="get"
          className="mt-8 grid gap-3 rounded-xl bg-white p-3 shadow-lg sm:grid-cols-[1fr_220px_auto]"
        >
          <label className="sr-only" htmlFor="home-q">
            {t("searchPlaceholder")}
          </label>
          <input
            id="home-q"
            name="q"
            placeholder={t("searchPlaceholder")}
            className="rounded-lg border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none focus:border-emerald-600"
          />
          <label className="sr-only" htmlFor="home-country">
            {t("locationPlaceholder")}
          </label>
          <select
            id="home-country"
            name="country"
            defaultValue=""
            className="rounded-lg border border-slate-200 px-4 py-3 text-sm text-slate-900 outline-none focus:border-emerald-600"
          >
            <option value="">{t("locationPlaceholder")}</option>
            {countries.map((country) => (
              <option key={country.id} value={country.iso2}>
                {country.name}
              </option>
            ))}
          </select>
          <button type="submit" className={buttonVariants({ size: "lg" })}>
            {tc("search")}
          </button>
        </form>

        <div className="mt-6 flex flex-wrap gap-3 text-sm">
          <Link
            href="/register?role=company"
            className="rounded-lg bg-white/10 px-4 py-2 font-medium text-white ring-1 ring-white/30 hover:bg-white/20"
          >
            {t("heroCtaCompany")}
          </Link>
          <Link
            href="/offers"
            className="rounded-lg px-4 py-2 font-medium text-emerald-50 hover:bg-white/10"
          >
            {t("heroCtaSearch")} →
          </Link>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          [t("statsOffers"), stats.publishedOffers],
          [t("statsCompanies"), stats.totalCompanies],
          [t("statsStudents"), stats.totalStudents],
          [t("statsCountries"), stats.totalCountries],
        ].map(([label, value]) => (
          <div
            key={String(label)}
            className="rounded-xl border border-slate-200 bg-white p-4 text-center shadow-sm"
          >
            <p className="text-2xl font-bold text-emerald-800">
              {formatNumber(Number(value), locale)}
            </p>
            <p className="mt-1 text-xs font-medium uppercase tracking-wide text-slate-500">
              {label}
            </p>
          </div>
        ))}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">{t("aboutTitle")}</h2>
        <p className="mt-3 max-w-3xl text-slate-700">{t("aboutBody")}</p>
      </section>

      <section>
        <h2 className="mb-5 text-2xl font-bold tracking-tight text-slate-900">{t("howTitle")}</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            [t("how1Title"), t("how1Body")],
            [t("how2Title"), t("how2Body")],
            [t("how3Title"), t("how3Body")],
            [t("how4Title"), t("how4Body")],
          ].map(([title, body]) => (
            <div key={title} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
              <h3 className="font-semibold text-slate-900">{title}</h3>
              <p className="mt-2 text-sm text-slate-600">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="mb-5 text-2xl font-bold tracking-tight text-slate-900">{t("featuresTitle")}</h2>
        <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            t("featAggregation"),
            t("featSunuLiguey"),
            t("featAi"),
            t("featCompanies"),
            t("featSecurity"),
            t("featLang"),
          ].map((feature) => (
            <li key={feature} className="flex items-start gap-2 rounded-xl border border-emerald-100 bg-emerald-50 p-4 text-sm text-emerald-900">
              <span aria-hidden="true">✓</span>
              <span>{feature}</span>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <div className="mb-4 flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold text-slate-900">{t("recentTitle")}</h2>
            <p className="text-sm text-slate-600">{t("recentSubtitle")}</p>
          </div>
          <Link
            href="/offers"
            className="text-sm font-semibold text-emerald-700 hover:text-emerald-900"
          >
            {tc("viewAll")} →
          </Link>
        </div>

        {recent.items.length === 0 ? (
          <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            {t("noRecent")}
          </p>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {recent.items.map((offer) => (
              <OfferCard key={offer.id} offer={offer} locale={locale} />
            ))}
          </div>
        )}
      </section>

      <section className="grid gap-4 rounded-2xl border border-emerald-100 bg-emerald-50 p-6 md:grid-cols-2">
        <div>
          <h2 className="text-xl font-bold text-emerald-900">{tc("student")}</h2>
          <p className="mt-2 text-sm text-emerald-900/80">
            {t("heroSubtitle")}
          </p>
          <Link
            href="/register?role=student"
            className={buttonVariants({ className: "mt-4" })}
          >
            {tc("register")}
          </Link>
        </div>
        <div>
          <h2 className="text-xl font-bold text-emerald-900">{tc("company")}</h2>
          <p className="mt-2 text-sm text-emerald-900/80">{t("heroCtaCompany")}</p>
          <Link
            href="/register?role=company"
            className={buttonVariants({ variant: "outline", className: "mt-4" })}
          >
            {t("heroCtaCompany")}
          </Link>
        </div>
      </section>
    </div>
  );
}
