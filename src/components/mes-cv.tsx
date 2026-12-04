"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

type SavedCv = { id: string; nom: string | null; contenu: string; updatedAt: string };

export function MesCv() {
  const t = useTranslations("mesCv");
  const [cvs, setCvs] = useState<SavedCv[]>([]);

  useEffect(() => {
    void fetch("/api/cv/saved")
      .then((r) => r.json())
      .then((data: { cvs?: SavedCv[] }) => setCvs(data.cvs ?? []))
      .catch(() => setCvs([]));
  }, []);

  async function remove(id: string) {
    await fetch(`/api/cv/saved/${id}`, { method: "DELETE" });
    setCvs((prev) => prev.filter((c) => c.id !== id));
  }

  if (cvs.length === 0) return <p className="text-sm text-slate-500">{t("empty")}</p>;

  return (
    <div className="space-y-4">
      {cvs.map((cv) => (
        <div key={cv.id} className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-semibold text-slate-900">{cv.nom ?? "CV"}</h3>
            <span className="text-xs text-slate-500">{new Date(cv.updatedAt).toLocaleString()}</span>
          </div>
          <p className="mt-2 line-clamp-3 text-sm text-slate-600">{cv.contenu.slice(0, 240)}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <a
              href={`/api/cv/pdf/${cv.id}`}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-800"
            >
              {t("pdf")}
            </a>
            <button
              type="button"
              onClick={() => void remove(cv.id)}
              className="inline-flex items-center justify-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-sm font-medium text-red-800 hover:bg-red-50"
            >
              {t("delete")}
            </button>
          </div>
        </div>
      ))}
    </div>
  );
}
