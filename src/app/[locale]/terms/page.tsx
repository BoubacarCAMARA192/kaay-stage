import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "legal" });
  return { title: t("termsTitle") };
}

export default async function TermsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("legal");

  return (
    <div className="prose prose-sm max-w-3xl">
      <h1>{t("termsTitle")}</h1>
      <p>
        L&apos;utilisation de Kaay Stage implique l&apos;acceptation des présentes
        conditions. Les étudiants doivent fournir des informations exactes. Les
        entreprises doivent publier des offres conformes à la réglementation applicable.
      </p>
      <h2>Contenus</h2>
      <p>
        Les offres et documents transmis ne doivent pas contenir de contenu illicite,
        discriminatoire ou trompeur. Kaay Stage peut modérer ou retirer tout contenu non
        conforme.
      </p>
      <h2>Responsabilité</h2>
      <p>
        Kaay Stage met en relation étudiants et entreprises. Les parties restent
        responsables des engagements pris lors d&apos;un stage.
      </p>
    </div>
  );
}
