import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/server/auth/session";
import { generateCv } from "@/server/gemini/features";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function str(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "STUDENT") {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;

  if (body.consent !== true) {
    return NextResponse.json({ error: "consent required (Google Gemini)" }, { status: 400 });
  }

  const nom = str(body.nom, 120);
  const email = str(body.email, 200) || user.email;
  const telephone = str(body.telephone, 40);
  const formation = str(body.formation, 500);
  const experience = str(body.experience, 2000);
  const competences = str(body.competences, 1500);
  const langues = str(body.langues, 300);
  const objectif = str(body.objectif, 800);
  const details = str(body.details, 4000);
  const locale = body.locale === "en" ? "en" : "fr";

  if (!nom || !formation || !competences) {
    return NextResponse.json({ error: "nom, formation, competences required" }, { status: 400 });
  }
  if (email && !email.includes("@")) {
    return NextResponse.json({ error: "invalid email" }, { status: 400 });
  }

  const student = await db.student.findUnique({
    where: { userId: user.id },
    include: { country: true, city: true },
  });

  const profile = [
    `Nom : ${nom}`,
    `Email : ${email}`,
    `Téléphone : ${telephone || student?.phone || user.phone || ""}`,
    `Localisation : ${[student?.city?.name, student?.country?.name].filter(Boolean).join(", ")}`,
    `Formation : ${formation}`,
    `Expériences : ${experience}`,
    `Compétences : ${competences}`,
    `Langues : ${langues}`,
    `Objectif : ${objectif}`,
    `Niveau : ${student?.level ?? ""}`,
    `Université : ${student?.university ?? ""}`,
    `Filière : ${student?.filiere ?? ""}`,
    `Année de diplôme : ${student?.graduationYear ?? ""}`,
    `Bio : ${student?.bio ?? ""}`,
    `LinkedIn : ${student?.linkedinUrl ?? ""}`,
    `Portfolio : ${student?.portfolioUrl ?? ""}`,
  ].join("\n");

  try {
    const cv = await generateCv({ profile, details, locale });
    if (!cv) return NextResponse.json({ error: "gemini not configured (GEMINI_API_KEY)" }, { status: 503 });
    const contenu = cv.slice(0, 30000);

    const saved = await db.generatedCv.create({
      data: { userId: user.id, nom: nom || null, contenu },
    });

    return NextResponse.json({ cv: contenu, id: saved.id });
  } catch (error) {
    const detail = error instanceof Error ? error.message : String(error);
    console.error("cv/generate failed", detail);
    return NextResponse.json({ error: "generation failed", detail }, { status: 502 });
  }
}
