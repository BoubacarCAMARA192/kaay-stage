import type { ExternalOffer } from "./types";

const INTERNSHIP_HINTS = [
  "internship",
  "intern",
  "stage",
  "stagiaire",
  "apprentice",
  "apprenti",
  "apprentissage",
  "apprenticeship",
  "trainee",
  "traineeship",
  "praktikum",
  "praktikant",
  "werkstudent",
  "werkstaetig",
  "werkstätigkeit",
  "berufseinstieg",
  "hilfstaetigkeit",
  "hilfstätigkeit",
  "student",
  "débutant",
  "debutant",
];

export function onlyInternships(): boolean {
  return process.env.AGGREGATION_INTERNSHIPS_ONLY !== "false";
}

export function isInternshipOffer(offer: ExternalOffer): boolean {
  const haystack = [
    offer.title,
    offer.description,
    offer.domain,
    ...(offer.tags ?? []),
  ]
    .join(" ")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  return INTERNSHIP_HINTS.some((hint) =>
    haystack.includes(hint.normalize("NFD").replace(/[\u0300-\u036f]/g, "")),
  );
}

export function normalizeDomain(value: string | undefined | null, fallback = "Autre"): string {
  const trimmed = (value ?? "").trim();
  return trimmed.length > 0 ? trimmed.slice(0, 120) : fallback;
}

export function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}
