import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { getCurrentUser } from "@/server/auth/session";

export default async function AdminLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);
  if (user.role !== "ADMIN") redirect(`/${locale}/dashboard`);

  const t = await getTranslations("admin");

  const links = [
    ["/admin", t("title")],
    ["/admin/users", t("users")],
    ["/admin/companies", t("companies")],
    ["/admin/offers", t("offers")],
    ["/admin/reports", t("reports")],
    ["/admin/statistics", t("statistics")],
  ] as const;

  return (
    <div className="space-y-6">
      <nav className="flex flex-wrap gap-1 rounded-xl border border-slate-200 bg-white p-2">
        {links.map(([href, label]) => (
          <Link
            key={href}
            href={href}
            className="rounded-lg px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
          >
            {label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
