import { geminiConfigured, geminiGenerate, type GeminiPart } from "./index";

export function geminiFeatureAvailable(): boolean {
  return geminiConfigured();
}

export async function analyzeCv(opts: {
  pdfBase64: string;
  mimeType?: string;
  locale?: string;
  extraProfile?: string;
}): Promise<string | null> {
  if (!geminiConfigured()) return null;
  const fr = opts.locale !== "en";
  const parts: GeminiPart[] = [
    { inline_data: { mime_type: opts.mimeType ?? "application/pdf", data: opts.pdfBase64 } },
    {
      text: [
        `Analyse ce CV d'étudiant. Réponds ${fr ? "en français" : "in English"}.`,
        "Structure :",
        `1) Compétences détectées (techniques, transversales, langues).`,
        `2) Expériences & projets résumés.`,
        `3) Formation.`,
        `4) Points forts.`,
        `5) Améliorations concrètes (sections manquantes, formulation, ATS, chiffres).`,
        `6) Suggestions de stages/emplois adaptés.`,
        `N'invente pas d'informations absentes du CV.`,
        opts.extraProfile ? `\nContexte étudiant : ${opts.extraProfile}` : "",
      ].join("\n"),
    },
  ];
  return geminiGenerate({ contents: [{ role: "user", parts }], temperature: 0.3 });
}

export async function recommendInternships(opts: {
  profile: string;
  offersContext: string;
  locale?: string;
}): Promise<string | null> {
  if (!geminiConfigured()) return null;
  const fr = opts.locale !== "en";
  const text = [
    `Voici le profil étudiant :\n${opts.profile}`,
    `\nVoici les offres disponibles :\n${opts.offersContext}`,
    `\nRecommande les offres les mieux adaptées. Réponds ${fr ? "en français" : "in English"}.`,
    `Pour chaque offre : titre, entreprise, localisation, modalités, **critères de sélection**, pourquoi ça matche, **lien d'application direct** si fourni.`,
    `N'invente ni offre ni lien ; appuie-toi uniquement sur la liste.`,
  ].join("\n");
  return geminiGenerate({ contents: [{ role: "user", parts: [{ text }] }], temperature: 0.3 });
}

export async function generateInterviewPrep(opts: {
  company: string;
  internship: string;
  profile: string;
  locale?: string;
}): Promise<string | null> {
  if (!geminiConfigured()) return null;
  const fr = opts.locale !== "en";
  const text = [
    `Prépare cet étudiant à un entretien de stage. Réponds ${fr ? "en français" : "in English"}.`,
    `Entreprise : ${opts.company}`,
    `Stage / poste : ${opts.internship}`,
    `Profil étudiant : ${opts.profile}`,
    `\nGénère : 1) questions probables (compétences, motivation, situation, entreprise) 2) exemples de réponses (méthode STAR) basés UNIQUEMENT sur le profil 3) questions à poser à l'entreprise 4) conseils.`,
    `N'invente pas de fausses expériences.`,
  ].join("\n");
  return geminiGenerate({ contents: [{ role: "user", parts: [{ text }] }], temperature: 0.4 });
}

export async function generateCv(opts: {
  profile: string;
  details?: string;
  locale?: string;
}): Promise<string | null> {
  if (!geminiConfigured()) return null;
  const fr = opts.locale !== "en";
  const text = [
    `Rédige un CV complet, professionnel et ATS-friendly ${fr ? "en français" : "in English"} pour cet étudiant.`,
    `Informations fournies :\n${opts.profile}`,
    opts.details ? `Précisions supplémentaires :\n${opts.details}` : "",
    `\nStructure : En-tête (nom, contact, titre), Profil/Résumé, Compétences, Expérience, Formation, Projets, Langues, Centres d'intérêt.`,
    `Sections manquantes à compléter marquées [À compléter]. N'invente PAS de fausses expériences, diplômes, ni coordonnées.`,
    `Format markdown éditable.`,
  ].join("\n");
  return geminiGenerate({ contents: [{ role: "user", parts: [{ text }] }], temperature: 0.4 });
}

export async function generateCoverLetter(opts: {
  company: string;
  internship: string;
  profile: string;
  details?: string;
  locale?: string;
}): Promise<string | null> {
  if (!geminiConfigured()) return null;
  const fr = opts.locale !== "en";
  const text = [
    `Rédige une lettre de motivation ${fr ? "en français" : "in English"} pour un stage.`,
    `Entreprise : ${opts.company}`,
    `Stage / poste : ${opts.internship}`,
    `Profil étudiant : ${opts.profile}`,
    opts.details ? `Précisions : ${opts.details}` : "",
    `\nFormat lettre complète, ton professionnel, personnalisé, éditable. N'invente pas de fausses expériences.`,
  ].join("\n");
  return geminiGenerate({ contents: [{ role: "user", parts: [{ text }] }], temperature: 0.5 });
}
