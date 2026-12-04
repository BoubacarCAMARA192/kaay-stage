import { stripHtml } from "../html";
import { normalizeDomain, truncate } from "../normalize";
import type { ExternalOffer, JobSource } from "../types";

const INTERNSHIP_TYPES = [
  "internship",
  "intern",
  "apprenticeship",
  "apprentice",
  "praktikum",
  "praktikumsvertrag",
  "praktikant",
  "praktikantin",
  "werkstudent",
  "werkstudentin",
  "hilfstätigkeit",
  "hilfstaetigkeit",
  "student college",
  "student school",
  "berufseinstieg",
];

function isInternshipJob(job: ArbeitnowJob): boolean {
  const types = (job.job_types ?? []).join(" ").toLowerCase();
  if (INTERNSHIP_TYPES.some((type) => types.includes(type))) return true;
  const title = (job.title ?? "").toLowerCase();
  return /\b(intern|internship|stage|stagiaire|apprenti|apprentice|trainee|praktikum|werkstudent)\b/.test(title);
}

type ArbeitnowJob = {
  slug?: string;
  company_name?: string;
  title?: string;
  description?: string;
  remote?: boolean;
  url?: string;
  tags?: string[];
  job_types?: string[];
  location?: string;
  created_at?: number;
};

const BASE_URL = "https://www.arbeitnow.com/api/job-board-api";

export const arbeitnowSource: JobSource = {
  key: "arbeitnow",
  name: "Arbeitnow",
  enabled() {
    return process.env.AGGREGATION_ARBEITNOW_ENABLED !== "false";
  },
  async fetchOffers(): Promise<ExternalOffer[]> {
    const response = await fetch(BASE_URL, {
      headers: { Accept: "application/json", "User-Agent": "KaayStage/1.0" },
      next: { revalidate: 0 },
    });
    if (!response.ok) {
      throw new Error(`Arbeitnow request failed: ${response.status}`);
    }
    const data = (await response.json()) as { data?: ArbeitnowJob[] };
    const jobs = data.data ?? [];
    return jobs
      .filter((job) => job.title && job.url && job.company_name)
      .map((job): ExternalOffer => {
        const externalId = String(job.slug ?? job.url);
        const publishedAt = job.created_at ? new Date(job.created_at * 1000) : undefined;
        const location = job.location?.trim();
        return {
          externalId,
          title: truncate((job.title ?? "").trim(), 200),
          description: truncate(stripHtml(job.description ?? ""), 6000) || "(Description non fournie par la source.)",
          companyName: truncate((job.company_name ?? "").trim(), 200),
          domain: normalizeDomain(job.tags?.[0], "Autre"),
          locationText: location ? truncate(location, 200) : undefined,
          workType: job.remote ? "REMOTE" : "ONSITE",
          publishedAt: publishedAt && !Number.isNaN(publishedAt.getTime()) ? publishedAt : undefined,
          url: job.url as string,
          tags: Array.isArray(job.tags) ? job.tags.slice(0, 20) : [],
          isInternship: isInternshipJob(job),
        };
      });
  },
};
