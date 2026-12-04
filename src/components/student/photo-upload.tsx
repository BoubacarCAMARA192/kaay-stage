"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import Image from "next/image";

export function PhotoUpload({ currentUrl }: { currentUrl?: string | null }) {
  const t = useTranslations("student");
  const [url, setUrl] = useState<string | null>(currentUrl ?? null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setLoading(true);
    setError("");
    try {
      const form = new FormData();
      form.set("photo", file);
      const response = await fetch("/api/photo", { method: "POST", body: form });
      const data = (await response.json()) as { photoUrl?: string; error?: string };
      if (data.photoUrl) {
        setUrl(`${data.photoUrl}?t=${Date.now()}`);
      } else setError(data.error ?? t("photoError"));
    } catch {
      setError(t("photoError"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex items-center gap-4">
      <div className="h-20 w-20 shrink-0 overflow-hidden rounded-full border border-slate-200 bg-slate-100">
        {url ? (
          <Image src={url} alt="" width={80} height={80} className="h-full w-full object-cover" unoptimized />
        ) : null}
      </div>
      <div className="space-y-1">
        <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" onChange={(e) => void onChange(e)} />
        {loading ? <p className="text-xs text-slate-500">…</p> : null}
        {error ? <p className="text-xs text-red-700">{error}</p> : null}
      </div>
    </div>
  );
}
