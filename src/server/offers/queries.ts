import "server-only";
import { db } from "@/lib/db";
import type { Prisma, WorkType, StudyLevel } from "@/generated/prisma/client";

export const OFFERS_PAGE_SIZE = 9;

export type OfferListItem = Prisma.OfferGetPayload<{
  include: {
    company: true;
    country: true;
    city: true;
    _count: { select: { applications: true } };
  };
}>;

export type OfferFilters = {
  q?: string;
  domain?: string;
  country?: string;
  city?: string;
  type?: string;
  level?: string;
  paid?: string;
  durationWeeks?: string;
  publishedSince?: string;
  sort?: string;
  page?: string;
};

const WORK_TYPES: WorkType[] = ["ONSITE", "REMOTE", "HYBRID"];
const LEVELS: StudyLevel[] = [
  "HIGH_SCHOOL",
  "BACHELOR",
  "MASTER",
  "ENGINEERING",
  "PHD",
  "OTHER",
];

function parsePage(page: string | undefined): number {
  const value = Number(page ?? "1");
  return Number.isFinite(value) && value > 0 ? Math.floor(value) : 1;
}

export function buildOfferWhere(filters: OfferFilters): Prisma.OfferWhereInput {
  const where: Prisma.OfferWhereInput = {
    status: "PUBLISHED",
    kind: "INTERNSHIP",
    deadline: { gte: new Date() },
  };

  if (filters.q?.trim()) {
    const q = filters.q.trim();
    where.OR = [
      { title: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { requiredProfile: { contains: q, mode: "insensitive" } },
      { domain: { contains: q, mode: "insensitive" } },
      { company: { name: { contains: q, mode: "insensitive" } } },
    ];
  }

  if (filters.domain?.trim()) where.domain = filters.domain.trim();
  if (filters.country?.trim()) {
    where.country = { iso2: filters.country.trim().toUpperCase() };
  }
  if (filters.city?.trim()) {
    where.city = { name: { contains: filters.city.trim(), mode: "insensitive" } };
  }
  if (filters.type && WORK_TYPES.includes(filters.type as WorkType)) {
    where.type = filters.type as WorkType;
  }
  if (filters.level && LEVELS.includes(filters.level as StudyLevel)) {
    where.level = filters.level as StudyLevel;
  }
  if (filters.paid === "true") where.paid = true;
  if (filters.paid === "false") where.paid = false;
  if (filters.durationWeeks) {
    const weeks = Number(filters.durationWeeks);
    if (Number.isFinite(weeks) && weeks > 0) {
      where.durationWeeks = { lte: weeks };
    }
  }
  if (filters.publishedSince) {
    const days = Number(filters.publishedSince);
    if (Number.isFinite(days) && days > 0) {
      where.publishedAt = { gte: new Date(Date.now() - days * 24 * 60 * 60 * 1000) };
    }
  }

  return where;
}

export async function listPublishedOffers(filters: OfferFilters) {
  const page = parsePage(filters.page);
  const where = buildOfferWhere(filters);
  const orderBy: Prisma.OfferOrderByWithRelationInput =
    filters.sort === "deadline"
      ? { deadline: "asc" }
      : { publishedAt: "desc" };

  const [items, total] = await Promise.all([
    db.offer.findMany({
      where,
      orderBy,
      skip: (page - 1) * OFFERS_PAGE_SIZE,
      take: OFFERS_PAGE_SIZE,
      include: {
        company: true,
        country: true,
        city: true,
        _count: { select: { applications: true } },
      },
    }),
    db.offer.count({ where }),
  ]);

  return {
    items,
    total,
    page,
    pageCount: Math.max(1, Math.ceil(total / OFFERS_PAGE_SIZE)),
  };
}

export async function getPublishedOfferBySlug(slug: string) {
  return db.offer.findFirst({
    where: { slug, status: "PUBLISHED", deadline: { gte: new Date() } },
    include: {
      company: { include: { country: true, city: true } },
      country: true,
      city: true,
      _count: { select: { applications: true } },
    },
  });
}

export async function getSimilarPublishedOffers(opts: {
  offerId: string;
  domain: string;
  countryId: string;
}) {
  return db.offer.findMany({
    where: {
      id: { not: opts.offerId },
      status: "PUBLISHED",
      deadline: { gte: new Date() },
      OR: [{ domain: opts.domain }, { countryId: opts.countryId }],
    },
    orderBy: { publishedAt: "desc" },
    take: 3,
    include: { company: true, country: true, city: true },
  });
}

export async function getCountries() {
  return db.country.findMany({ orderBy: { name: "asc" } });
}

export async function getCities(countryId?: string) {
  return db.city.findMany({
    where: countryId ? { countryId } : undefined,
    orderBy: { name: "asc" },
  });
}

export async function getDomains() {
  const rows = await db.offer.findMany({
    where: { status: "PUBLISHED" },
    select: { domain: true },
    distinct: ["domain"],
    orderBy: { domain: "asc" },
  });
  return rows.map((row) => row.domain);
}

export async function getPlatformStats() {
  const [
    totalUsers,
    totalStudents,
    totalCompanies,
    totalOffers,
    publishedOffers,
    totalApplications,
    totalCountries,
    newThisWeek,
  ] = await Promise.all([
    db.user.count({ where: { status: { not: "DELETED" } } }),
    db.student.count(),
    db.company.count(),
    db.offer.count(),
    db.offer.count({ where: { status: "PUBLISHED" } }),
    db.application.count(),
    db.country.count(),
    db.user.count({
      where: {
        createdAt: { gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000) },
        status: { not: "DELETED" },
      },
    }),
  ]);

  return {
    totalUsers,
    totalStudents,
    totalCompanies,
    totalOffers,
    publishedOffers,
    totalApplications,
    totalCountries,
    newThisWeek,
  };
}

export async function getUnreadNotificationCount(userId: string) {
  return db.notification.count({ where: { userId, readAt: null } });
}
