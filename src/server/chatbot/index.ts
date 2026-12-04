import "server-only";
import { db } from "@/lib/db";
import { geminiConfigured, geminiGenerate, type GeminiPart } from "@/server/gemini";

export type ChatbotMessage = { role: "user" | "assistant"; content: string };

export type ChatbotOffer = {
  title: string;
  slug: string;
  company: string;
  domain: string;
  location: string;
  sourcePlatform: string;
  applyUrl: string;
  internalUrl: string;
};

export type ChatbotReply = { reply: string; offers: ChatbotOffer[] };

export type ChatbotAudio = { data: string; mimeType: string };

const FR = "fr";

function normalize(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function has(haystack: string, ...needles: string[]): boolean {
  const h = normalize(haystack);
  return needles.some((n) => h.includes(normalize(n)));
}

async function searchOffers(query: string, take = 3, kind?: "INTERNSHIP" | "JOB"): Promise<ChatbotOffer[]> {
  const q = query.trim();
  const where = {
    status: "PUBLISHED" as const,
    deadline: { gte: new Date() },
    ...(kind ? { kind } : {}),
    ...(q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" as const } },
            { domain: { contains: q, mode: "insensitive" as const } },
            { description: { contains: q, mode: "insensitive" as const } },
            { company: { name: { contains: q, mode: "insensitive" as const } } },
            { locationText: { contains: q, mode: "insensitive" as const } },
            { city: { name: { contains: q, mode: "insensitive" as const } } },
            { country: { name: { contains: q, mode: "insensitive" as const } } },
          ],
        }
      : {}),
  };

  const offers = await db.offer.findMany({
    where,
    orderBy: { publishedAt: "desc" },
    take,
    include: { company: true, country: true, city: true },
  });

  return offers.map((offer) => ({
    title: offer.title,
    slug: offer.slug,
    company: offer.company.name,
    domain: offer.domain,
    location: [offer.city?.name, offer.locationText, offer.country.name].filter(Boolean).join(", "),
    sourcePlatform: offer.sourcePlatform,
    applyUrl: offer.sourceUrl ?? "",
    internalUrl: `/offers/${offer.slug}`,
  }));
}

export async function chatbotReply(opts: {
  message: string;
  history?: ChatbotMessage[];
  locale?: string;
  audio?: ChatbotAudio;
}): Promise<ChatbotReply> {
  const locale = opts.locale === "en" ? "en" : FR;
  const fr = locale === FR;
  const msg = opts.message.trim();
  const norm = normalize(msg);

  if (geminiConfigured() && (msg || opts.audio)) {
    try {
      const gemini = await answerWithGemini(opts, locale, msg);
      if (gemini) return gemini;
    } catch {
    }
  }

  if (!msg) {
    return {
      reply: opts.audio
        ? fr
          ? "Note vocale reçue, mais l'IA (Gemini) n'est pas configurée (GEMINI_API_KEY). Réessaie en texte."
          : "Voice note received, but AI (Gemini) isn't configured (GEMINI_API_KEY). Try text."
        : fr
          ? "Pose-moi une question."
          : "Ask me anything.",
      offers: [],
    };
  }

  if (has(norm, "bonjour", "salut", "hello", "hi", "hey", "bonsoir")) {
    return {
      reply: fr
        ? "Bonjour ! Je suis ABDALLAH. Je peux trouver des stages/emplois, expliquer comment postuler, ou t'orienter. Que cherches-tu ?"
        : "Hi! I'm ABDALLAH. I can find internships/jobs, explain how to apply, or guide you. What are you looking for?",
      offers: [],
    };
  }

  if (has(norm, "contact", "telephone", "whatsapp", "appel", "email", "mail")) {
    return {
      reply: fr
        ? "Contact : cboubacar288@gmail.com, +221 76 462 16 59 (appel & WhatsApp). Page /contact."
        : "Contact: cboubacar288@gmail.com, +221 76 462 16 59 (call & WhatsApp). See /contact.",
      offers: [],
    };
  }

  if (has(norm, "comment postuler", "how to apply", "postuler", "apply", "candidature")) {
    return {
      reply: fr
        ? "Sur une annonce Kaay : bouton Postuler (CV PDF + lettre). Sur une annonce agrégée : bouton « Postuler sur la plateforme source » avec le lien direct réel."
        : "On a Kaay listing: Apply (PDF CV + letter). On an aggregated listing: 'Apply on the source platform' with the real direct link.",
      offers: await searchOffers("", 3),
    };
  }

  if (has(norm, "sunu liguey", "sunu-liguey")) {
    return {
      reply: fr
        ? "Sunu Liguey : section détachée listant tous les emplois/stages agrégés en temps réel + notifications. Page /sunu-liguey."
        : "Sunu Liguey: detached section listing all aggregated jobs/internships in real time + notifications. Page /sunu-liguey.",
      offers: await searchOffers("", 3),
    };
  }

  const orientation = has(norm, "orientation", "quel metier", "quel stage", "je suis etudiant", "i am a student", "conseil");
  const wantsJobs = has(norm, "emploi", "job", "employ", "cdi", "cdd", "salari");
  const kind = wantsJobs ? undefined : ("INTERNSHIP" as const);
  const keyword = msg
    .replace(/\b(je|cherche|un|une|des|le|la|les|de|du|en|sur|stage|stages|emploi|emplois|poste|pour|etudiant|étudiant|student|i|am|a|an|the|looking|for|in|at|and)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  const offers = await searchOffers(keyword || msg, 3, kind);

  if (offers.length > 0) {
    const intro = orientation
      ? fr
        ? "Voici des pistes selon ton profil :"
        : "Here are picks matching your profile:"
      : fr
        ? "Voici des annonces correspondantes :"
        : "Here are matching listings:";
    return { reply: intro, offers };
  }

  return {
    reply: fr
      ? "Aucune annonce exacte. Essaie un autre mot-clé (domaine, ville, pays, entreprise). Voir aussi Sunu Liguey pour tout en temps réel."
      : "No exact match. Try another keyword (domain, city, country, company). See Sunu Liguey for everything in real time.",
    offers: await searchOffers("", 3),
  };
}

async function answerWithGemini(
  opts: { message: string; history?: ChatbotMessage[]; locale?: string; audio?: ChatbotAudio },
  locale: string,
  msg: string,
): Promise<ChatbotReply | null> {
  const fr = locale === FR;
  const norm = normalize(msg);
  const wantsJobs = has(norm, "emploi", "job", "employ", "cdi", "cdd", "salari");
  const kind = wantsJobs ? undefined : ("INTERNSHIP" as const);

  const keyword = msg
    .replace(/\b(je|cherche|un|une|des|le|la|les|de|du|en|sur|stage|stages|emploi|emplois|poste|pour|etudiant|étudiant|student|i|am|a|an|the|looking|for|in|at|and)\b/gi, " ")
    .replace(/\s+/g, " ")
    .trim();

  const offers = await searchOffers(keyword || msg, 5, kind);

  const context = offers.length
    ? offers
        .map(
          (o, i) =>
            `${i + 1}. ${o.title} — ${o.company} — ${o.domain} — ${o.location || "?"} — ` +
            `${o.sourcePlatform} — appliquer: ${o.applyUrl || `/offers/${o.slug}`}`,
        )
        .join("\n")
    : fr
      ? "Aucune annonce correspondante dans la base."
      : "No matching listing in the database.";

  const systemInstruction = [
    `Tu es ABDALLAH, IA d'orientation et de recherche de stages/emplois de Kaay Stage.`,
    `Ton nom est ABDALLAH ; ne te présente jamais comme « assistant ».`,
    `Réponds ${fr ? "en FRANÇAIS" : "in ENGLISH"} : clair, précis, haut niveau, sans jargon inutile, structuré.`,
    `Tu peux transcrire une NOTE VOCALE (audio) si fournie et y répondre.`,
    `La note vocale peut être en FRANÇAIS ou en ANGLAIS : transcris-la dans sa langue puis réponds en ${fr ? "français" : "English"}.`,
    `Appuie-toi UNIQUEMENT sur le CONTEXTE d'annonces ci-dessous ; n'invente ni annonce ni lien.`,
    `Si rien ne correspond, dis-le et propose Sunu Liguey ou d'affiner les mots-clés.`,
    `Mentionne la localisation, les modalités et les critères de sélection quand disponibles.`,
    `CONTEXTE:\n${context}`,
  ].join("\n");

  const history = (opts.history ?? []).map((m) => ({
    role: m.role === "assistant" ? ("model" as const) : ("user" as const),
    parts: [{ text: m.content }],
  }));

  const parts: GeminiPart[] = [];
  if (opts.audio) {
    parts.push({ inline_data: { mime_type: opts.audio.mimeType, data: opts.audio.data } });
  }
  parts.push({ text: msg || (fr ? "Transcris cette note vocale et réponds." : "Transcribe this voice note and answer.") });

  const text = await geminiGenerate({
    systemInstruction,
    contents: [...history, { role: "user", parts }],
    temperature: 0.4,
  });

  if (!text) return null;
  return { reply: text, offers };
}
