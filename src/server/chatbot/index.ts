import "server-only";
import { db } from "@/lib/db";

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
}): Promise<ChatbotReply> {
  const locale = opts.locale === "en" ? "en" : FR;
  const fr = locale === FR;
  const msg = opts.message.trim();
  const norm = normalize(msg);

  if (!msg) {
    return { reply: fr ? "Pose-moi une question." : "Ask me anything.", offers: [] };
  }

  if (has(norm, "bonjour", "salut", "hello", "hi", "hey", "bonsoir")) {
    return {
      reply: fr
        ? "Bonjour ! Je suis ton assistant. Je peux trouver des stages/emplois, expliquer comment postuler, ou t'orienter. Que cherches-tu ?"
        : "Hi! I'm your assistant. I can find internships/jobs, explain how to apply, or guide you. What are you looking for?",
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
