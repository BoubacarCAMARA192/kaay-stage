import type { ExternalOffer, JobSource } from "../types";

export const linkedinSource: JobSource = {
  key: "linkedin",
  name: "LinkedIn",
  enabled() {
    return Boolean(process.env.LINKEDIN_API_TOKEN);
  },
  async fetchOffers(): Promise<ExternalOffer[]> {
    const token = process.env.LINKEDIN_API_TOKEN;
    if (!token) return [];

    const endpoint = process.env.LINKEDIN_JOBS_ENDPOINT;
    if (!endpoint) {
      throw new Error(
        "LinkedIn connector requires an official LinkedIn Jobs API endpoint (LINKEDIN_JOBS_ENDPOINT) " +
          "and partner access; LinkedIn provides no public no-auth jobs feed and scraping is not permitted.",
      );
    }

    const response = await fetch(endpoint, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      next: { revalidate: 0 },
    });
    if (!response.ok) {
      throw new Error(`LinkedIn request failed: ${response.status}`);
    }

    const data = (await response.json()) as { elements?: unknown[]; jobs?: unknown[] };
    const elements = (data.elements ?? data.jobs ?? []) as Array<Record<string, unknown>>;

    return elements
      .map((el): ExternalOffer | null => {
        const title = (el.title ?? el.jobTitle ?? "") as string;
        const url = (el.url ?? el.applyUrl ?? el.jobUrl ?? "") as string;
        const companyName = (el.companyName ?? el.company ?? el.employer ?? "") as string;
        if (!title || !url || !companyName) return null;
        return {
          externalId: String(el.id ?? el.jobId ?? url),
          title: title.trim().slice(0, 200),
          description: String(el.description ?? el.summary ?? "").replace(/<[^>]+>/g, " ").slice(0, 6000),
          companyName: String(companyName).trim().slice(0, 200),
          domain: String(el.domain ?? el.category ?? "Autre").trim().slice(0, 120) || "Autre",
          locationText: typeof el.location === "string" ? (el.location as string).slice(0, 200) : undefined,
          workType: "ONSITE",
          url: String(url),
          tags: [],
          isInternship: /\b(intern|internship|stage|stagiaire|apprenti|apprentice|trainee)\b/i.test(title),
        };
      })
      .filter((offer): offer is ExternalOffer => offer !== null);
  },
};
