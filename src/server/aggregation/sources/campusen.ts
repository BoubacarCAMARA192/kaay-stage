import type { ExternalOffer, JobSource } from "../types";

export const campusenSource: JobSource = {
  key: "campusen",
  name: "Campusen",
  enabled() {
    return Boolean(process.env.CAMPUSEN_API_TOKEN) && Boolean(process.env.CAMPUSEN_API_ENDPOINT);
  },
  async fetchOffers(): Promise<ExternalOffer[]> {
    const token = process.env.CAMPUSEN_API_TOKEN;
    const endpoint = process.env.CAMPUSEN_API_ENDPOINT;
    if (!token || !endpoint) {
      return [];
    }

    const response = await fetch(endpoint, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
      next: { revalidate: 0 },
    });
    if (!response.ok) {
      throw new Error(`Campusen request failed: ${response.status}`);
    }

    const data = (await response.json()) as { offers?: Array<Record<string, unknown>>; jobs?: Array<Record<string, unknown>> };
    const items = (data.offers ?? data.jobs ?? []) as Array<Record<string, unknown>>;

    return items
      .map((item): ExternalOffer | null => {
        const title = String(item.title ?? item.name ?? "").trim();
        const url = String(item.url ?? item.link ?? "").trim();
        const companyName = String(item.company ?? item.structure ?? item.employer ?? item.organization ?? "").trim();
        if (!title || !url || !companyName) return null;
        return {
          externalId: String(item.id ?? url),
          title: title.slice(0, 200),
          description: String(item.description ?? "").replace(/<[^>]+>/g, " ").slice(0, 6000),
          companyName: companyName.slice(0, 200),
          domain: String(item.domain ?? item.filiere ?? "Autre").slice(0, 120),
          locationText: typeof item.location === "string" ? (item.location as string).slice(0, 200) : undefined,
          countryCode: "SN",
          workType: "ONSITE",
          url,
          tags: [],
          isInternship: true,
        };
      })
      .filter((o): o is ExternalOffer => o !== null);
  },
};
