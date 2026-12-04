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

async function ensureCountry(code: string | undefined, fallbackId: string): Promise<string> {
  if (!code) return fallbackId;
  const iso2 = code.trim().toUpperCase().slice(0, 2);
  if (iso2.length !== 2) return fallbackId;
  const existing = await db.country.findUnique({ where: { iso2 } });
  return existing?.id ?? fallbackId;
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

async function uniqueSlug(base: string): Promise<string> {
  let slug = base;
  let counter = 1;
  while (await db.offer.findUnique({ where: { slug } })) {
    slug = `${base}-${counter}`.slice(0, 120);
    counter += 1;
  }
  return slug;
}

function deadlineFor(offer: ExternalOffer): Date {
  if (offer.deadline && !Number.isNaN(offer.deadline.getTime())) return offer.deadline;
  const base = offer.publishedAt ?? new Date();
  return new Date(base.getTime() + DEFAULT_DEADLINE_DAYS * 24 * 60 * 60 * 1000);
}

export async function syncSource(source: JobSource) {
  const fetched = await source.fetchOffers();
  const offers = onlyInternships() ? fetched.filter(isInternshipOffer) : fetched;

  const fallbackCountry = await ensureFallbackCountry();
  const seenExternalIds: string[] = [];

  for (const offer of offers) {
    const externalId = offer.externalId;
    if (!externalId) continue;
    seenExternalIds.push(externalId);

    const companyId = await ensureCompany(offer.companyName, offer.companyWebsite, source.key);
    const countryId = await ensureCountry(offer.countryCode, fallbackCountry.id);
    const now = new Date();

    const data = {
      title: offer.title,
      domain: offer.domain,
      description: offer.description,
      locationText: offer.locationText ?? null,
      countryId,
      cityId: null,
      type: offer.workType,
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
        sourcePlatform_sourceExternalId: {
          sourcePlatform: source.key,
          sourceExternalId: externalId,
        },
      },
      create: {
        ...data,
        slug: await uniqueSlug(externalSlug(source, offer)),
      },
      update: data,
    });
  }

  if (seenExternalIds.length > 0) {
    await db.offer.updateMany({
      where: {
        sourcePlatform: source.key,
        sourceExternalId: { notIn: seenExternalIds },
        status: "PUBLISHED",
      },
      data: { status: "CLOSED", closedAt: new Date() },
    });
  }

  return { source: source.key, name: source.name, fetched: fetched.length, synced: offers.length };
}

export async function syncAllSources() {
  const sources = listSources();
  const results: Array<Record<string, unknown>> = [];
  for (const source of sources) {
    try {
      results.push(await syncSource(source));
    } catch (error) {
      results.push({
        source: source.key,
        name: source.name,
        error: error instanceof Error ? error.message : String(error),
      });
    }
  }
  return results;
}
