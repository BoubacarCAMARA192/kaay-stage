import { stripHtml } from "../html";
import { normalizeDomain, truncate } from "../normalize";
import type { ExternalOffer, JobSource } from "../types";

type RemotiveJob = {
  id: number | string;
  title?: string;
  company_name?: string;
  category?: string;
  tags?: string[];
  job_type?: string;
  publication_date?: string;
  candidate_required_location?: string;
  salary?: string;
  description?: string;
  url?: string;
};

const BASE_URL = "https://remotive.com/api/remote-jobs";

export const remotiveSource: JobSource = {
  key: "remotive",
  name: "Remotive",
  enabled() {
    return process.env.AGGREGATION_REMOTIVE_ENABLED !== "false";
  },
  async fetchOffers(): Promise<ExternalOffer[]> {
    const limit = Number(process.env.AGGREGATION_REMOTIVE_LIMIT ?? "200");
    const response = await fetch(`${BASE_URL}?limit=${Number.isFinite(limit) ? limit : 200}`, {
      headers: { Accept: "application/json", "User-Agent": "KaayStage/1.0" },
      next: { revalidate: 0 },
    });
    if (!response.ok) {
      throw new Error(`Remotive request failed: ${response.status}`);
    }
    const data = (await response.json()) as { jobs?: RemotiveJob[] };
    const jobs = data.jobs ?? [];
    return jobs
      .filter((job) => job.title && job.url && job.company_name)
      .map((job): ExternalOffer => {
        const externalId = String(job.id);
        const publishedAt = job.publication_date ? new Date(job.publication_date) : undefined;
        const location = job.candidate_required_location?.trim();
        return {
          externalId,
          title: truncate((job.title ?? "").trim(), 200),
          description: truncate(stripHtml(job.description ?? ""), 6000) || "(Description non fournie par la source.)",
          companyName: truncate((job.company_name ?? "").trim(), 200),
          domain: normalizeDomain(job.category, "Autre"),
          locationText: location ? truncate(location, 200) : undefined,
          workType: "REMOTE",
          publishedAt: publishedAt && !Number.isNaN(publishedAt.getTime()) ? publishedAt : undefined,
          url: job.url as string,
          tags: Array.isArray(job.tags) ? job.tags.slice(0, 20) : [],
          isInternship:
            (job.job_type ?? "").toLowerCase().includes("internship") ||
            /\b(intern|internship|stage|stagiaire|apprenti|apprentice|trainee)\b/i.test(job.title ?? ""),
        };
      });
  },
};
