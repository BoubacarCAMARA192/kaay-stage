import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";

const SENEGAL_PLATFORMS = [
  { name: "Senjob", url: "https://senjob.com", kind: "Stage & emploi" },
  { name: "JobAfrique", url: "https://www.jobafrique.com", kind: "Stage & emploi" },
  { name: "Sénégal Recrutement", url: "https://www.senegalrecrutement.com", kind: "Stage & emploi" },
  { name: "Espace Sénégal Emploi", url: "https://www.espacesenegalemploi.com", kind: "Stage & emploi" },
  { name: "Emploi Dakar", url: "https://www.emploidakar.com", kind: "Emploi" },
  { name: "Emploi Sénégal", url: "https://www.emploi-senegal.com", kind: "Emploi" },
  { name: "Expat Dakar Jobs", url: "https://www.expat-dakar.com", kind: "Emploi" },
  { name: "Novojob Sénégal", url: "https://www.novojob.com", kind: "Emploi" },
  { name: "LinkedIn Sénégal", url: "https://www.linkedin.com/jobs/", kind: "Stage & emploi" },
];

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "senegalPlatforms" });
  return { title: t("title") };
}

export default async function SenegalPlatformsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("senegalPlatforms");

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">{t("title")}</h1>
        <p className="mt-2 text-slate-600">{t("intro")}</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {SENEGAL_PLATFORMS.map((platform) => (
          <a key={platform.name} href={platform.url} target="_blank" rel="noopener noreferrer" className="block">
            <Card className="h-full transition-shadow hover:shadow-md">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-semibold text-slate-900">{platform.name}</h3>
                <Badge tone="neutral">{platform.kind}</Badge>
              </div>
              <p className="mt-1 break-all text-xs text-slate-500">{platform.url}</p>
            </Card>
          </a>
        ))}
      </div>

      <p className="text-xs text-slate-500">{t("note")}</p>
    </div>
  );
}
