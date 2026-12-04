"use client";

import { useLocale } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { routing } from "@/i18n/routing";
import { cn } from "@/lib/utils";

export function LanguageSwitcher() {
  const locale = useLocale();
  const pathname = usePathname();

  return (
    <div className="flex items-center gap-1" aria-label="Language">
      {routing.locales.map((item) => (
        <Link
          key={item}
          href={pathname}
          locale={item}
          className={cn(
            "rounded px-2 py-1 text-xs font-semibold uppercase hover:bg-slate-100",
            item === locale ? "bg-emerald-50 text-emerald-800" : "text-slate-500",
          )}
          aria-current={item === locale ? "true" : undefined}
        >
          {item}
        </Link>
      ))}
    </div>
  );
}
