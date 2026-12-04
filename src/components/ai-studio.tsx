"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

export function AiStudio({ locale }: { locale: string }) {
  const t = useTranslations("ai");
  const [analysis, setAnalysis] = useState("");
  const [recommendation, setRecommendation] = useState("");
  const [letter, setLetter] = useState("");
  const [cv, setCv] = useState("");
  const [prep, setPrep] = useState("");
  const [loading, setLoading] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function analyzeCv(file: File | null) {
    setLoading("cv");
    setError("");
    try {
      const form = new FormData();
      form.set("locale", locale);
      if (file) form.set("cv", file);
      const response = await fetch("/api/cv/analyze", { method: "POST", body: form });
      const data = (await response.json()) as { analysis?: string; error?: string };
      if (data.analysis) setAnalysis(data.analysis);
      else setError(data.error ?? t("error"));
    } catch {
      setError(t("error"));
    } finally {
      setLoading(null);
    }
  }

  async function recommend() {
    setLoading("reco");
    setError("");
    try {
      const response = await fetch("/api/cv/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ locale }),
      });
      const data = (await response.json()) as { recommendation?: string };
      setRecommendation(data.recommendation ?? t("notConfigured"));
    } catch {
      setError(t("error"));
    } finally {
      setLoading(null);
    }
  }

  async function generateLetter(formData: FormData) {
    setLoading("letter");
    setError("");
    try {
      const response = await fetch("/api/letter/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company: String(formData.get("company") ?? ""),
          internship: String(formData.get("internship") ?? ""),
          details: String(formData.get("details") ?? ""),
          locale,
        }),
      });
      const data = (await response.json()) as { letter?: string; error?: string };
      if (data.letter) setLetter(data.letter);
      else setError(data.error ?? t("error"));
    } catch {
      setError(t("error"));
    } finally {
      setLoading(null);
    }
  }

  async function generatePrep(formData: FormData) {
    setLoading("prep");
    setError("");
    try {
      const response = await fetch("/api/interview/prep", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company: String(formData.get("company") ?? ""),
          internship: String(formData.get("internship") ?? ""),
          locale,
        }),
      });
      const data = (await response.json()) as { prep?: string; error?: string };
      if (data.prep) setPrep(data.prep);
      else setError(data.error ?? t("error"));
    } catch {
      setError(t("error"));
    } finally {
      setLoading(null);
    }
  }

  async function generateCv(formData: FormData) {
    setLoading("cvgen");
    setError("");
    try {
      const response = await fetch("/api/cv/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ details: String(formData.get("details") ?? ""), locale }),
      });
      const data = (await response.json()) as { cv?: string; error?: string };
      if (data.cv) setCv(data.cv);
      else setError(data.error ?? t("error"));
    } catch {
      setError(t("error"));
    } finally {
      setLoading(null);
    }
  }

  return (
    <div className="space-y-6">
      {error ? <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">{error}</p> : null}

      <Card className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">{t("cvTitle")}</h2>
        <p className="text-sm text-slate-600">{t("cvHint")}</p>
        <Input
          type="file"
          accept="application/pdf,.pdf"
          aria-label={t("cvTitle")}
          onChange={(e) => {
            const file = e.target.files?.[0] ?? null;
            void analyzeCv(file);
          }}
        />
        <Button type="button" variant="outline" onClick={() => void analyzeCv(null)} disabled={loading === "cv"}>
          {t("cvUseMine")}
        </Button>
        {loading === "cv" ? <p className="text-sm text-slate-500">…</p> : null}
        {analysis ? (
          <pre className="whitespace-pre-line rounded-lg bg-slate-50 p-4 text-sm text-slate-800">{analysis}</pre>
        ) : null}
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">{t("recoTitle")}</h2>
        <p className="text-sm text-slate-600">{t("recoHint")}</p>
        <Button type="button" onClick={() => void recommend()} disabled={loading === "reco"}>
          {t("recoCta")}
        </Button>
        {loading === "reco" ? <p className="text-sm text-slate-500">…</p> : null}
        {recommendation ? (
          <pre className="whitespace-pre-line rounded-lg bg-slate-50 p-4 text-sm text-slate-800">{recommendation}</pre>
        ) : null}
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">{t("letterTitle")}</h2>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void generateLetter(new FormData(e.currentTarget));
          }}
        >
          <Field label={t("letterCompany")} htmlFor="company">
            <Input id="company" name="company" required />
          </Field>
          <Field label={t("letterInternship")} htmlFor="internship">
            <Input id="internship" name="internship" required />
          </Field>
          <Field label={t("letterDetails")} htmlFor="details">
            <Textarea id="details" name="details" rows={3} />
          </Field>
          <Button type="submit" disabled={loading === "letter"}>
            {t("letterCta")}
          </Button>
        </form>
        {loading === "letter" ? <p className="text-sm text-slate-500">…</p> : null}
        {letter ? (
          <Textarea
            className="font-mono"
            value={letter}
            onChange={(e) => setLetter(e.target.value)}
            rows={14}
            aria-label={t("letterTitle")}
          />
        ) : null}
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">{t("cvGenTitle")}</h2>
        <p className="text-sm text-slate-600">{t("cvGenHint")}</p>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void generateCv(new FormData(e.currentTarget));
          }}
        >
          <Field label={t("cvGenDetails")} htmlFor="cvgen-details">
            <Textarea id="cvgen-details" name="details" rows={4} />
          </Field>
          <Button type="submit" disabled={loading === "cvgen"}>
            {t("cvGenCta")}
          </Button>
        </form>
        {loading === "cvgen" ? <p className="text-sm text-slate-500">…</p> : null}
        {cv ? (
          <Textarea
            className="font-mono"
            value={cv}
            onChange={(e) => setCv(e.target.value)}
            rows={18}
            aria-label={t("cvGenTitle")}
          />
        ) : null}
      </Card>

      <Card className="space-y-3">
        <h2 className="text-lg font-semibold text-slate-900">{t("prepTitle")}</h2>
        <p className="text-sm text-slate-600">{t("prepHint")}</p>
        <form
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            void generatePrep(new FormData(e.currentTarget));
          }}
        >
          <Field label={t("letterCompany")} htmlFor="prep-company">
            <Input id="prep-company" name="company" required />
          </Field>
          <Field label={t("letterInternship")} htmlFor="prep-internship">
            <Input id="prep-internship" name="internship" required />
          </Field>
          <Button type="submit" disabled={loading === "prep"}>
            {t("prepCta")}
          </Button>
        </form>
        {loading === "prep" ? <p className="text-sm text-slate-500">…</p> : null}
        {prep ? <pre className="whitespace-pre-line rounded-lg bg-slate-50 p-4 text-sm text-slate-800">{prep}</pre> : null}
      </Card>

      <Card className="space-y-2">
        <h2 className="text-lg font-semibold text-slate-900">{t("assistantTitle")}</h2>
        <p className="text-sm text-slate-600">{t("assistantHint")}</p>
      </Card>
    </div>
  );
}
