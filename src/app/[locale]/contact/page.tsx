import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Card } from "@/components/ui/card";
import { CONTACT } from "@/lib/contact";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "contact" });
  return { title: t("title") };
}

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("contact");

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl font-bold text-slate-900">{t("title")}</h1>
        <p className="mt-2 text-slate-600">{t("intro")}</p>
      </div>

      <Card>
        <dl className="space-y-4 text-sm">
          <div>
            <dt className="font-semibold text-slate-900">{t("email")}</dt>
            <dd className="mt-1">
              <a className="text-emerald-700 hover:text-emerald-900" href={`mailto:${CONTACT.email}`}>
                {CONTACT.email}
              </a>
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-900">{t("call")}</dt>
            <dd className="mt-1">
              <a className="text-emerald-700 hover:text-emerald-900" href={CONTACT.telHref}>
                {CONTACT.phoneDisplay} ({CONTACT.phoneRaw})
              </a>
            </dd>
          </div>
          <div>
            <dt className="font-semibold text-slate-900">{t("whatsapp")}</dt>
            <dd className="mt-1">
              <a
                className="text-emerald-700 hover:text-emerald-900"
                href={CONTACT.whatsappHref}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t("whatsappCta")} {CONTACT.whatsappRaw}
              </a>
            </dd>
          </div>
        </dl>
      </Card>
    </div>
  );
}
