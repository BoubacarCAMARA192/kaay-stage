import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/server/auth/session";
import { generateCoverLetter } from "@/server/gemini/features";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "STUDENT") {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => ({}))) as {
    company?: string;
    internship?: string;
    details?: string;
    locale?: string;
  };

  const company = (body.company ?? "").trim().slice(0, 200);
  const internship = (body.internship ?? "").trim().slice(0, 300);
  const details = (body.details ?? "").trim().slice(0, 2000);
  const locale = body.locale === "en" ? "en" : "fr";

  if (!company || !internship) {
    return NextResponse.json({ error: "company and internship required" }, { status: 400 });
  }

  const student = await db.student.findUnique({ where: { userId: user.id } });

  const profile = student
    ? [
        `${student.firstName} ${student.lastName}`,
        `Formation : ${student.formation ?? ""}`,
        `Filière : ${student.filiere ?? ""}`,
        `Niveau : ${student.level}`,
        `Université : ${student.university ?? ""}`,
        `Bio : ${student.bio ?? ""}`,
      ].join("\n")
    : "";

  try {
    const letter = await generateCoverLetter({ company, internship, profile, details, locale });
    if (!letter) return NextResponse.json({ error: "gemini not configured (GEMINI_API_KEY)" }, { status: 503 });
    return NextResponse.json({ letter });
  } catch {
    return NextResponse.json({ error: "generation failed" }, { status: 502 });
  }
}
