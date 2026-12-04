import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/server/auth/session";
import { generateInterviewPrep } from "@/server/gemini/features";
import { checkAndConsumeAiQuota } from "@/server/ai/quota";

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
    locale?: string;
  };
  const company = (body.company ?? "").trim().slice(0, 200);
  const internship = (body.internship ?? "").trim().slice(0, 300);
  const locale = body.locale === "en" ? "en" : "fr";

  if (!company || !internship) {
    return NextResponse.json({ error: "company and internship required" }, { status: 400 });
  }

  const quota = await checkAndConsumeAiQuota(user.id);
  if (!quota.allowed) {
    return NextResponse.json({ error: "daily quota exceeded", quota }, { status: 429 });
  }

  const student = await db.student.findUnique({ where: { userId: user.id } });
  const profile = student
    ? `${student.firstName} ${student.lastName}\nFormation : ${student.formation ?? ""}\nFilière : ${student.filiere ?? ""}\nNiveau : ${student.level}\nUniversité : ${student.university ?? ""}\nBio : ${student.bio ?? ""}`
    : "";

  try {
    const prep = await generateInterviewPrep({ company, internship, profile, locale });
    if (!prep) return NextResponse.json({ error: "gemini not configured (GEMINI_API_KEY)" }, { status: 503 });
    return NextResponse.json({ prep, quota });
  } catch {
    return NextResponse.json({ error: "generation failed" }, { status: 502 });
  }
}
