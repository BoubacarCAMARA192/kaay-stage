import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@/generated/prisma/client";
import { slugify } from "@/lib/slug";
import { isInternshipOffer, onlyInternships } from "./normalize";
import { listSources } from "./sources";
import type { ExternalOffer, JobSource } from "./types";

const db = new PrismaClient({
  adapter: new PrismaPg({
    connectionString:
      process.env.DATABASE_URL ??
      "postgresql://postgres:postgres@localhost:5432/kaaystage?schema=public",
  }),
});

const FALLBACK_COUNTRY_CODE = "XX";
const DEFAULT_DEADLINE_DAYS = 60;

async function ensureFallbackCountry() {
  return db.country.upsert({
    where: { iso2: FALLBACK_COUNTRY_CODE },
    create: {
      iso2: FALLBACK_COUNTRY_CODE,
      iso3: "XXX",
      name: "Monde",
      phonePrefix: "",
      currencyCode: "USD",
      timezone: "UTC",
    },
    update: {},
  });
}

async function ensureCompany(name: string, website?: string, sourcePlatform = "aggregated"): Promise<string> {
  const trimmed = name.trim() || "Entreprise inconnue";
  const existing = await db.company.findFirst({
    where: { name: { equals: trimmed, mode: "insensitive" } },
  });
  if (existing) return existing.id;

  const slug = slugify(trimmed) || "entreprise";
  const email = `${slug}-${Math.random().toString(36).slice(2, 8)}@aggregated.kaay-stage.local`;
  const passwordHash = await bcrypt.hash(Math.random().toString(36).slice(2), 12);

  const user = await db.user.create({
    data: {
      email,
      passwordHash,
      role: "COMPANY",
      status: "ACTIVE",
      emailVerified: new Date(),
      locale: "fr",
    },
  });

  const company = await db.company.create({
    data: {
      userId: user.id,
      name: trimmed,
      website: website ?? undefined,
      industry: "Autre",
      verificationStatus: "VERIFIED",
      verifiedAt: new Date(),
      description: `Entreprise agrégée automatiquement (${sourcePlatform}).`,
    },
  });

  return company.id;
}

function externalSlug(source: JobSource, offer: ExternalOffer): string {
  const suffix =
    slugify(offer.externalId) || slugify(offer.title) || Math.random().toString(36).slice(2, 8);
  return `${source.key}-${suffix}`.slice(0, 120);
}

function deadlineFor(offer: ExternalOffer): Date {
  if (offer.deadline && !Number.isNaN(offer.deadline.getTime())) return offer.deadline;
  const base = offer.publishedAt ?? new Date();
  return new Date(base.getTime() + DEFAULT_DEADLINE_DAYS * 24 * 60 * 60 * 1000);
}

const SYNC_CONCURRENCY = 16;

function companyKey(name: string): string {
  return (name.trim() || "Entreprise inconnue").toLowerCase();
}

export async function syncSource(source: JobSource) {
  const fetched = await source.fetchOffers();
  const offers = (onlyInternships() ? fetched.filter(isInternshipOffer) : fetched).filter((o) => o.externalId);

  const fallbackCountry = await ensureFallbackCountry();

  const existingRows = await db.offer.findMany({
    where: { sourcePlatform: source.key },
    select: { sourceExternalId: true },
  });
  const existingIds = new Set(
    existingRows.map((r) => r.sourceExternalId).filter((v): v is string => Boolean(v)),
  );

  const usedSlugs = new Set((await db.offer.findMany({ select: { slug: true } })).map((r) => r.slug));
  const companyCache = new Map<string, string>();
  const countryCache = new Map<string, string>();

  async function companyIdFor(offer: ExternalOffer): Promise<string> {
    const key = companyKey(offer.companyName);
    const cached = companyCache.get(key);
    if (cached) return cached;
    const id = await ensureCompany(offer.companyName, offer.companyWebsite, source.key);
    companyCache.set(key, id);
    return id;
  }

  async function countryIdFor(offer: ExternalOffer): Promise<string> {
    const raw = offer.countryCode?.trim().toUpperCase().slice(0, 2) ?? "";
    if (raw.length !== 2) return fallbackCountry.id;
    const cached = countryCache.get(raw);
    if (cached) return cached;
    const existing = await db.country.findUnique({ where: { iso2: raw } });
    const id = existing?.id ?? fallbackCountry.id;
    countryCache.set(raw, id);
    return id;
  }

  const uniqueCompanyNames = new Set(offers.map((o) => companyKey(o.companyName)));
  for (const key of uniqueCompanyNames) {
    const sample = offers.find((o) => companyKey(o.companyName) === key)!;
    await companyIdFor(sample);
  }

  function uniqueSlugSync(base: string): string {
    let slug = base;
    let counter = 1;
    while (usedSlugs.has(slug)) {
      slug = `${base}-${counter}`.slice(0, 120);
      counter += 1;
    }
    usedSlugs.add(slug);
    return slug;
  }

  const seenExternalIds: string[] = [];
  const createdTitles: string[] = [];

  async function processOffer(offer: ExternalOffer) {
    const externalId = offer.externalId;
    seenExternalIds.push(externalId);

    const [companyId, countryId] = await Promise.all([companyIdFor(offer), countryIdFor(offer)]);
    const now = new Date();
    const isNew = !existingIds.has(externalId);

    const data = {
      title: offer.title,
      domain: offer.domain,
      description: offer.description,
      locationText: offer.locationText ?? null,
      countryId,
      cityId: null,
      type: offer.workType,
      kind: isInternshipOffer(offer) ? ("INTERNSHIP" as const) : ("JOB" as const),
      paid: offer.paid ?? false,
      salaryAmount: offer.salaryAmount ?? null,
      salaryCurrency: offer.salaryCurrency ?? null,
      duration: "Non précisé",
      startDate: offer.startDate ?? null,
      deadline: deadlineFor(offer),
      status: "PUBLISHED" as const,
      publishedAt: offer.publishedAt ?? now,
      sourcePlatform: source.key,
      sourceUrl: offer.url,
      sourceExternalId: externalId,
      syncedAt: now,
      companyId,
    };

    await db.offer.upsert({
      where: {
        sourcePlatform_sourceExternalId: { sourcePlatform: source.key, sourceExternalId: externalId },
      },
      create: { ...data, slug: uniqueSlugSync(externalSlug(source, offer)) },
      update: data,
    });

    if (isNew) createdTitles.push(offer.title);
  }

  for (let i = 0; i < offers.length; i += SYNC_CONCURRENCY) {
    await Promise.all(offers.slice(i, i + SYNC_CONCURRENCY).map(processOffer));
  }

  if (createdTitles.length > 0) {
    await notifyNewOffers(source, createdTitles);
  }

  await db.offer.updateMany({
    where: {
      sourcePlatform: source.key,
      status: "PUBLISHED",
      sourceExternalId: { notIn: seenExternalIds },
    },
    data: { status: "CLOSED", closedAt: new Date() },
  });

  return {
    source: source.key,
    name: source.name,
    fetched: fetched.length,
    synced: offers.length,
    created: createdTitles.length,
  };
}

async function notifyNewOffers(source: JobSource, titles: string[]) {
  const recipients = await db.user.findMany({
    where: { status: "ACTIVE", role: { in: ["STUDENT", "ADMIN"] } },
    select: { id: true },
  });
  if (recipients.length === 0) return;

  const count = titles.length;
  const title =
    count === 1 ? `Nouvelle offre : ${titles[0].slice(0, 120)}` : `${count} nouvelles offres`;
  const body =
    count === 1
      ? `Une nouvelle annonce agrégée depuis ${source.name}.`
      : `${count} nouvelles annonces agrégées depuis ${source.name}.`;

  await db.notification.createMany({
    data: recipients.map((recipient) => ({
      userId: recipient.id,
      type: "NEW_OFFER" as const,
      title,
      body,
      data: JSON.stringify({ section: "sunu-liguey", source: source.key }),
    })),
  });
}

export async function syncAllSources() {
  const sources = listSources();
  const settled = await Promise.allSettled(sources.map((source) => syncSource(source)));
  return settled.map((result, index) => {
    const source = sources[index];
    if (result.status === "fulfilled") return result.value;
    return {
      source: source.key,
      name: source.name,
      error: result.reason instanceof Error ? result.reason.message : String(result.reason),
    };
  });
}
