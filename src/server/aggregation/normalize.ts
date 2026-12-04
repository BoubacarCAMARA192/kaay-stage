import type { ExternalOffer } from "./types";

function normalize(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

const INTERNSHIP_PATTERNS: RegExp[] = [
  /\bintern(ship|s)?\b/,
  /\bstagiaires?\b/,
  /\bstage[s]?\b/,
  /\bapprenti(s|ce|sage)?\b/,
  /\bapprentice(s)?\b/,
  /\bapprenticeship\b/,
  /\btrainee(s)?\b/,
  /\btraineeship\b/,
  /\bpraktik(um|ant|antin|umsvertrag)\b/,
  /\bwerkstudent(en|in)?\b/,
  /\bwerkstaetigkeit\b/,
  /\bhilfstaetigkeit\b/,
  /\bberufseinstieg\b/,
  /\bstudent\b/,
  /\bend of stud(y|ies)\b/,
  /\bfin d[' ]etudes\b/,
];

export function onlyInternships(): boolean {
  return process.env.AGGREGATION_INTERNSHIPS_ONLY !== "false";
}

export function isInternshipOffer(offer: ExternalOffer): boolean {
  if (offer.isInternship === true) return true;
  const haystack = [offer.title, offer.domain, ...(offer.tags ?? [])].map(normalize).join(" ");
  return INTERNSHIP_PATTERNS.some((pattern) => pattern.test(haystack));
}

export function normalizeDomain(value: string | undefined | null, fallback = "Autre"): string {
  const trimmed = (value ?? "").trim();
  return trimmed.length > 0 ? trimmed.slice(0, 120) : fallback;
}

export function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1).trimEnd()}…`;
}
