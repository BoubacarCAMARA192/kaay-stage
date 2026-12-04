import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "legal" });
  return { title: t("privacyTitle") };
}

export default async function PrivacyPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("legal");

  return (
    <div className="prose prose-sm max-w-3xl">
      <h1>{t("privacyTitle")}</h1>
      <p>{t("gdpr")}</p>
      <h2>Données collectées</h2>
      <p>
        Nous collectons les informations de compte, de profil, les documents transmis
        (CV, lettre de motivation) et l&apos;historique des candidatures. Ces données sont
        utilisées pour la mise en relation entre étudiants et entreprises.
      </p>
      <h2>Vos droits</h2>
      <p>
        Vous pouvez exporter vos données depuis votre profil ou supprimer votre compte.
        Pour toute demande : privacy@kaaystage.example.
      </p>
      <h2>Conservation et sécurité</h2>
      <p>
        Les données sont stockées de manière sécurisée, les mots de passe sont hachés et
        l&apos;accès aux documents est contrôlé côté serveur.
      </p>
    </div>
  );
}
