import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/server/auth/session";

export const dynamic = "force-dynamic";

function opt(value: FormDataEntryValue | null): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "STUDENT") return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const form = await request.formData();
  const firstName = String(form.get("firstName") ?? "").trim();
  const lastName = String(form.get("lastName") ?? "").trim();
  if (!firstName || !lastName) return NextResponse.json({ error: "nom/prénom requis" }, { status: 400 });

  const linkedin = opt(form.get("linkedinUrl"));
  const portfolio = opt(form.get("portfolioUrl"));

  await db.student.update({
    where: { userId: user.id },
    data: {
      firstName,
      lastName,
      formation: opt(form.get("formation")),
      filiere: opt(form.get("filiere")),
      university: opt(form.get("university")),
      phone: opt(form.get("phone")),
      bio: opt(form.get("bio")),
      linkedinUrl: linkedin && /^https?:\/\//i.test(linkedin) ? linkedin : null,
      portfolioUrl: portfolio && /^https?:\/\//i.test(portfolio) ? portfolio : null,
    },
  });

  return NextResponse.json({ ok: true });
}
