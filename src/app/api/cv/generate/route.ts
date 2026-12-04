import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/server/auth/session";
import { generateCv } from "@/server/gemini/features";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "STUDENT") {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as { details?: string; locale?: string };
  const details = (body.details ?? "").trim().slice(0, 4000);
  const locale = body.locale === "en" ? "en" : "fr";

  const student = await db.student.findUnique({
    where: { userId: user.id },
    include: { country: true, city: true },
  });

  const profile = [
    `${student?.firstName ?? ""} ${student?.lastName ?? ""}`.trim(),
    `Email : ${user.email}`,
    `Téléphone : ${student?.phone ?? user.phone ?? ""}`,
    `Localisation : ${[student?.city?.name, student?.country?.name].filter(Boolean).join(", ")}`,
    `Formation : ${student?.formation ?? ""}`,
    `Filière : ${student?.filiere ?? ""}`,
    `Niveau : ${student?.level ?? ""}`,
    `Université : ${student?.university ?? ""}`,
    `Année de diplôme : ${student?.graduationYear ?? ""}`,
    `Bio : ${student?.bio ?? ""}`,
    `LinkedIn : ${student?.linkedinUrl ?? ""}`,
    `Portfolio : ${student?.portfolioUrl ?? ""}`,
  ].join("\n");

  try {
    const cv = await generateCv({ profile, details, locale });
    if (!cv) return NextResponse.json({ error: "gemini not configured (GEMINI_API_KEY)" }, { status: 503 });
    return NextResponse.json({ cv });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.error("cv/generate failed", detail);
    return NextResponse.json({ error: "generation failed", detail }, { status: 502 });
  }
}
