import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/server/auth/session";
import { recommendInternships } from "@/server/gemini/features";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "STUDENT") {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as { locale?: string };
  const locale = body.locale === "en" ? "en" : "fr";

  const student = await db.student.findUnique({
    where: { userId: user.id },
    include: { country: true, city: true },
  });
  if (!student) return NextResponse.json({ error: "no student" }, { status: 400 });

  const profile = [
    `${student.firstName} ${student.lastName}`,
    `Formation : ${student.formation ?? ""}`,
    `Filière : ${student.filiere ?? ""}`,
    `Niveau : ${student.level}`,
    `Université : ${student.university ?? ""}`,
    `Localisation : ${[student.city?.name, student.country?.name].filter(Boolean).join(", ")}`,
    `Bio : ${student.bio ?? ""}`,
  ].join("\n");

  const offers = await db.offer.findMany({
    where: { status: "PUBLISHED", kind: "INTERNSHIP", deadline: { gte: new Date() } },
    orderBy: { publishedAt: "desc" },
    take: 25,
    include: { company: true, country: true, city: true },
  });

  const offersContext = offers
    .map(
      (o, i) =>
        `${i + 1}. ${o.title} — ${o.company.name} — ${o.domain} — ${[o.city?.name, o.locationText, o.country.name].filter(Boolean).join(", ")} — ` +
        `${o.type} — critères: ${o.requiredProfile ?? "?"} — ${o.sourcePlatform} — appliquer: ${o.sourceUrl ?? `/offers/${o.slug}`}`,
    )
    .join("\n");

  const offersPayload = offers.map((o) => ({
    title: o.title,
    slug: o.slug,
    company: o.company.name,
    domain: o.domain,
    location: [o.city?.name, o.locationText, o.country.name].filter(Boolean).join(", "),
    sourcePlatform: o.sourcePlatform,
    applyUrl: o.sourceUrl ?? "",
    internalUrl: `/offers/${o.slug}`,
  }));

  try {
    const recommendation = await recommendInternships({ profile, offersContext, locale });
    return NextResponse.json({ recommendation, offers: offersPayload });
  } catch {
    return NextResponse.json({ recommendation: null, offers: offersPayload });
  }
}
