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
  const [savedCvId, setSavedCvId] = useState<string | null>(null);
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
        body: JSON.stringify({
          nom: String(formData.get("nom") ?? ""),
          email: String(formData.get("email") ?? ""),
          telephone: String(formData.get("telephone") ?? ""),
          formation: String(formData.get("formation") ?? ""),
          experience: String(formData.get("experience") ?? ""),
          competences: String(formData.get("competences") ?? ""),
          langues: String(formData.get("langues") ?? ""),
          objectif: String(formData.get("objectif") ?? ""),
          details: String(formData.get("details") ?? ""),
          consent: formData.get("consent") === "on",
          locale,
        }),
      });
      const data = (await response.json()) as { cv?: string; id?: string; error?: string; detail?: string };
      if (data.cv) {
        setCv(data.cv);
        setSavedCvId(data.id ?? null);
      } else setError([data.error ?? t("error"), data.detail].filter(Boolean).join(" — "));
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
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label={t("cvNom")} htmlFor="cvgen-nom">
              <Input id="cvgen-nom" name="nom" required />
            </Field>
            <Field label={t("cvEmail")} htmlFor="cvgen-email">
              <Input id="cvgen-email" name="email" type="email" />
            </Field>
            <Field label={t("cvTelephone")} htmlFor="cvgen-telephone">
              <Input id="cvgen-telephone" name="telephone" />
            </Field>
            <Field label={t("cvLangues")} htmlFor="cvgen-langues">
              <Input id="cvgen-langues" name="langues" />
            </Field>
          </div>
          <Field label={t("cvFormation")} htmlFor="cvgen-formation">
            <Textarea id="cvgen-formation" name="formation" rows={2} required />
          </Field>
          <Field label={t("cvExperience")} htmlFor="cvgen-experience">
            <Textarea id="cvgen-experience" name="experience" rows={3} />
          </Field>
          <Field label={t("cvCompetences")} htmlFor="cvgen-competences">
            <Textarea id="cvgen-competences" name="competences" rows={2} required />
          </Field>
          <Field label={t("cvObjectif")} htmlFor="cvgen-objectif">
            <Textarea id="cvgen-objectif" name="objectif" rows={2} />
          </Field>
          <Field label={t("cvGenDetails")} htmlFor="cvgen-details">
            <Textarea id="cvgen-details" name="details" rows={3} />
          </Field>
          <label className="flex items-start gap-2 text-sm text-slate-700">
            <input type="checkbox" name="consent" required className="mt-1" />
            <span>{t("cvConsent")}</span>
          </label>
          <Button type="submit" disabled={loading === "cvgen"}>
            {t("cvGenCta")}
          </Button>
        </form>
        {loading === "cvgen" ? <p className="text-sm text-slate-500">…</p> : null}
        {cv ? (
          <div className="space-y-2">
            <Textarea
              className="font-mono"
              value={cv}
              onChange={(e) => setCv(e.target.value)}
              rows={18}
              aria-label={t("cvGenTitle")}
            />
            <div className="flex flex-wrap gap-2">
              {savedCvId ? (
                <button
                  type="button"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-800 hover:bg-slate-50"
                  onClick={async () => {
                    if (!savedCvId) return;
                    await fetch(`/api/cv/saved/${savedCvId}`, {
                      method: "PATCH",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ contenu: cv }),
                    });
                  }}
                >
                  {t("cvGenSave")}
                </button>
              ) : null}
              {savedCvId ? (
                <a
                  href={`/api/cv/pdf/${savedCvId}`}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-800"
                >
                  {t("cvGenPdf")}
                </a>
              ) : null}
            </div>
            <p className="text-xs text-slate-500">{t("cvGenSaved")}</p>
          </div>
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
