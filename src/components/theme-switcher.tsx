"use client";

import { useEffect, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

type Mode = "light" | "dark" | "system";
type Accent = "emerald" | "blue" | "violet" | "rose" | "amber";
type Theme = { mode: Mode; accent: Accent };

const ACCENTS: Array<{ value: Accent; swatch: string }> = [
  { value: "emerald", swatch: "#059669" },
  { value: "blue", swatch: "#2563eb" },
  { value: "violet", swatch: "#7c3aed" },
  { value: "rose", swatch: "#e11d48" },
  { value: "amber", swatch: "#d97706" },
];

const STORAGE_KEY = "kaay-theme";
const DEFAULT_THEME: Theme = { mode: "system", accent: "emerald" };

const listeners = new Set<() => void>();
let cached: Theme = readTheme();

function systemDark(): boolean {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function applyTheme(mode: Mode, accent: Accent) {
  const root = document.documentElement;
  const dark = mode === "dark" || (mode === "system" && systemDark());
  root.classList.toggle("dark", dark);
  root.setAttribute("data-accent", accent);
  root.style.colorScheme = dark ? "dark" : "light";
}

function readTheme(): Theme {
  if (typeof window === "undefined") return DEFAULT_THEME;
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved) as Partial<Theme>;
      return { mode: parsed.mode ?? "system", accent: parsed.accent ?? "emerald" };
    }
  } catch {
  }
  return DEFAULT_THEME;
}

function emit() {
  for (const listener of listeners) listener();
}

function setTheme(next: Theme) {
  cached = next;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
  }
  applyTheme(next.mode, next.accent);
  emit();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const onMediaChange = () => {
    if (cached.mode === "system") {
      applyTheme("system", cached.accent);
      emit();
    }
  };
  media.addEventListener("change", onMediaChange);
  return () => {
    listeners.delete(listener);
    media.removeEventListener("change", onMediaChange);
  };
}

export function ThemeSwitcher() {
  const t = useTranslations("theme");
  const theme = useSyncExternalStore(subscribe, () => cached, () => DEFAULT_THEME);

  useEffect(() => {
    applyTheme(theme.mode, theme.accent);
  }, [theme]);

  return (
    <details className="relative">
      <summary
        className={cn(
          "cursor-pointer list-none rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-600",
        )}
        aria-label={t("button")}
        title={t("button")}
      >
        <span aria-hidden="true">◐</span>
        <span className="ms-1 hidden sm:inline">{t("button")}</span>
      </summary>
      <div className="absolute end-0 z-50 mt-2 w-56 space-y-3 rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{t("mode")}</p>
          <div className="grid grid-cols-3 gap-1">
            {(["light", "dark", "system"] as Mode[]).map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setTheme({ ...theme, mode: item })}
                className={cn(
                  "rounded-lg border px-2 py-1.5 text-xs font-medium",
                  theme.mode === item
                    ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                    : "border-slate-200 text-slate-600 hover:bg-slate-100",
                )}
                aria-pressed={theme.mode === item}
              >
                {t(item)}
              </button>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">{t("accent")}</p>
          <div className="flex flex-wrap gap-2">
            {ACCENTS.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => setTheme({ ...theme, accent: item.value })}
                className={cn(
                  "h-7 w-7 rounded-full border-2",
                  theme.accent === item.value ? "border-slate-900" : "border-transparent",
                )}
                style={{ backgroundColor: item.swatch }}
                aria-label={t(`accents.${item.value}`)}
                title={t(`accents.${item.value}`)}
                aria-pressed={theme.accent === item.value}
              />
            ))}
          </div>
        </div>
      </div>
    </details>
  );
}
