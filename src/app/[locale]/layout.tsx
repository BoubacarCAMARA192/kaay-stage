import type { Metadata } from "next";
import Image from "next/image";
import { NextIntlClientProvider, hasLocale } from "next-intl";
import { getMessages, getTranslations, setRequestLocale } from "next-intl/server";
import { notFound } from "next/navigation";
import { routing } from "@/i18n/routing";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/server/auth/session";
import { getUnreadNotificationCount } from "@/server/offers/queries";
import { logoutAction } from "@/server/auth/actions";
import { LanguageSwitcher } from "@/components/language-switcher";
import { ThemeSwitcher } from "@/components/theme-switcher";
import { Chatbot } from "@/components/chatbot";
import { buttonVariants } from "@/components/ui/button";
import "../globals.css";

export const viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  maximumScale: 5,
};

export const metadata: Metadata = {
  title: {
    default: "Kaay Stage",
    template: "%s · Kaay Stage",
  },
  description:
    "Kaay Stage — Trouve ton stage. Construis ton avenir. Plateforme internationale de stages.",
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  icons: {
    icon: "/kaay-stage-logo.png",
    apple: "/kaay-stage-logo.png",
  },
};

const rtlLocales = new Set<string>();

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();
  const t = await getTranslations("nav");
  const tc = await getTranslations("common");
  const user = await getCurrentUser();
  const unread = user ? await getUnreadNotificationCount(user.id) : 0;

  return (
    <html lang={locale} dir={rtlLocales.has(locale) ? "rtl" : "ltr"} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{var s=JSON.parse(localStorage.getItem('kaay-theme')||'{}');var m=s.mode||'system';var a=s.accent||'emerald';var d=m==='dark'||(m==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);var r=document.documentElement;r.classList.toggle('dark',d);r.setAttribute('data-accent',a);r.style.colorScheme=d?'dark':'light';}catch(e){}})();",
          }}
        />
      </head>
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <NextIntlClientProvider messages={messages}>
          <a href="#main" className="sr-only focus:not-sr-only">
            {tc("appName")}
          </a>
          <div className="flex min-h-screen flex-col">
            <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
              <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-3">
                <Link href="/" className="flex items-center gap-2 text-lg font-bold tracking-tight text-emerald-800">
                  <Image src="/kaay-stage-logo.png" alt="Kaay Stage" width={48} height={48} className="h-12 w-12 rounded" priority />
                  <span>
                    Kaay <span className="text-amber-500">Stage</span>
                  </span>
                </Link>

                <nav className="order-3 hidden w-full flex-wrap items-center gap-1 text-sm md:order-2 md:flex md:w-auto">
                  <Link
                    href="/offers"
                    className="rounded px-2.5 py-1.5 text-slate-700 hover:bg-slate-100"
                  >
                    {t("offers")}
                  </Link>
                  <Link
                    href="/sunu-liguey"
                    className="rounded px-2.5 py-1.5 font-semibold text-emerald-800 hover:bg-slate-100"
                  >
                    {t("sunuLiguey")}
                  </Link>
                  <Link href="/companies" className="rounded px-2.5 py-1.5 text-slate-700 hover:bg-slate-100">
                    {t("companies")}
                  </Link>
                  <Link href="/ai" className="rounded px-2.5 py-1.5 text-slate-700 hover:bg-slate-100">
                    {t("ai")}
                  </Link>
                  {user?.role === "STUDENT" ? (
                    <Link href="/mes-cv" className="rounded px-2.5 py-1.5 text-slate-700 hover:bg-slate-100">
                      {t("mesCv")}
                    </Link>
                  ) : null}
                  <Link href="/recut-connect" className="rounded px-2.5 py-1.5 font-semibold text-emerald-800 hover:bg-slate-100">
                    RECUT CONNECT
                  </Link>
                  {user?.role === "STUDENT" ? (
                    <>
                      <Link
                        href="/applications"
                        className="rounded px-2.5 py-1.5 text-slate-700 hover:bg-slate-100"
                      >
                        {t("applications")}
                      </Link>
                      <Link
                        href="/favorites"
                        className="rounded px-2.5 py-1.5 text-slate-700 hover:bg-slate-100"
                      >
                        {t("favorites")}
                      </Link>
                    </>
                  ) : null}
                  {user?.role === "COMPANY" ? (
                    <>
                      <Link
                        href="/company/offers"
                        className="rounded px-2.5 py-1.5 text-slate-700 hover:bg-slate-100"
                      >
                        {t("myOffers")}
                      </Link>
                      <Link
                        href="/company/candidates"
                        className="rounded px-2.5 py-1.5 text-slate-700 hover:bg-slate-100"
                      >
                        {t("candidates")}
                      </Link>
                    </>
                  ) : null}
                  {user?.role === "ADMIN" ? (
                    <Link
                      href="/admin"
                      className="rounded px-2.5 py-1.5 text-slate-700 hover:bg-slate-100"
                    >
                      {t("admin")}
                    </Link>
                  ) : null}
                </nav>

                <details className="order-3 w-full md:hidden">
                  <summary
                    className="flex min-h-[44px] cursor-pointer list-none items-center justify-between rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700"
                    aria-label={t("menu")}
                  >
                    <span>{t("menu")}</span>
                    <span aria-hidden="true">☰</span>
                  </summary>
                  <div className="mt-2 flex flex-col gap-1 rounded-xl border border-slate-200 bg-white p-2 shadow-lg">
                    <Link href="/offers" className="rounded px-3 py-2 text-sm text-slate-700 hover:bg-slate-100">{t("offers")}</Link>
                    <Link href="/sunu-liguey" className="rounded px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-slate-100">{t("sunuLiguey")}</Link>
                    <Link href="/companies" className="rounded px-3 py-2 text-sm text-slate-700 hover:bg-slate-100">{t("companies")}</Link>
                    <Link href="/ai" className="rounded px-3 py-2 text-sm text-slate-700 hover:bg-slate-100">{t("ai")}</Link>
                    <Link href="/recut-connect" className="rounded px-3 py-2 text-sm font-semibold text-emerald-800 hover:bg-slate-100">RECUT CONNECT</Link>
                    {user?.role === "STUDENT" ? (
                      <>
                        <Link href="/applications" className="rounded px-3 py-2 text-sm text-slate-700 hover:bg-slate-100">{t("applications")}</Link>
                        <Link href="/favorites" className="rounded px-3 py-2 text-sm text-slate-700 hover:bg-slate-100">{t("favorites")}</Link>
                        <Link href="/mes-cv" className="rounded px-3 py-2 text-sm text-slate-700 hover:bg-slate-100">{t("mesCv")}</Link>
                      </>
                    ) : null}
                    {user?.role === "COMPANY" ? (
                      <>
                        <Link href="/company/offers" className="rounded px-3 py-2 text-sm text-slate-700 hover:bg-slate-100">{t("myOffers")}</Link>
                        <Link href="/company/candidates" className="rounded px-3 py-2 text-sm text-slate-700 hover:bg-slate-100">{t("candidates")}</Link>
                      </>
                    ) : null}
                    {user?.role === "ADMIN" ? (
                      <Link href="/admin" className="rounded px-3 py-2 text-sm text-slate-700 hover:bg-slate-100">{t("admin")}</Link>
                    ) : null}
                  </div>
                </details>

                <div className="ms-auto flex items-center gap-2">
                  <ThemeSwitcher />
                  <LanguageSwitcher />
                  {user ? (
                    <>
                      <Link
                        href="/notifications"
                        className="relative rounded px-2 py-1.5 text-sm text-slate-700 hover:bg-slate-100"
                      >
                        {t("notifications")}
                        {unread > 0 ? (
                          <span className="absolute -end-1 -top-1 rounded-full bg-amber-500 px-1.5 text-[10px] font-bold text-white">
                            {unread}
                          </span>
                        ) : null}
                      </Link>
                      <Link
                        href="/dashboard"
                        className={buttonVariants({ variant: "outline", size: "sm" })}
                      >
                        {t("dashboard")}
                      </Link>
                      <form action={logoutAction}>
                        <input type="hidden" name="locale" value={locale} />
                        <button
                          type="submit"
                          className={buttonVariants({ variant: "ghost", size: "sm" })}
                        >
                          {tc("logout")}
                        </button>
                      </form>
                    </>
                  ) : (
                    <>
                      <Link
                        href="/login"
                        className={buttonVariants({ variant: "ghost", size: "sm" })}
                      >
                        {tc("login")}
                      </Link>
                      <Link
                        href="/register"
                        className={buttonVariants({ variant: "primary", size: "sm" })}
                      >
                        {tc("register")}
                      </Link>
                    </>
                  )}
                </div>
              </div>
            </header>

            <main id="main" className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">
              {children}
            </main>

            <Chatbot />

            <footer className="border-t border-slate-200 bg-white px-4 py-6 text-sm text-slate-500">
              <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
                <p className="flex items-center gap-2">
                  <Image src="/kaay-stage-logo.png" alt="Kaay Stage" width={48} height={48} className="h-12 w-12 rounded" />
                  © {new Date().getFullYear()} Kaay Stage
                </p>
                <div className="flex gap-4">
                  <Link href="/privacy" className="hover:text-slate-800">
                    {t("privacy")}
                  </Link>
                  <Link href="/terms" className="hover:text-slate-800">
                    {t("terms")}
                  </Link>
                  <Link href="/contact" className="hover:text-slate-800">
                    {t("contact")}
                  </Link>
                </div>
              </div>
            </footer>
          </div>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
