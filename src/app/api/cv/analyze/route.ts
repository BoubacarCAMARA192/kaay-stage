import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/server/auth/session";
import { readDocumentBytes } from "@/server/storage";
import { readFileBytes } from "@/server/storage";
import { assertPdf, FileValidationError } from "@/server/storage";
import { analyzeCv } from "@/server/gemini/features";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function profileText(student: {
  firstName: string;
  lastName: string;
  formation: string | null;
  filiere: string | null;
  level: string;
  university: string | null;
  bio: string | null;
}): string {
  return [
    `${student.firstName} ${student.lastName}`,
    student.formation && `Formation : ${student.formation}`,
    student.filiere && `Filière : ${student.filiere}`,
    `Niveau : ${student.level}`,
    student.university && `Université : ${student.university}`,
    student.bio,
  ]
    .filter(Boolean)
    .join(" · ");
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user || user.role !== "STUDENT") {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const student = await db.student.findUnique({ where: { userId: user.id } });
  if (!student) return NextResponse.json({ error: "no student" }, { status: 400 });

  const contentType = request.headers.get("content-type") ?? "";
  let pdfBase64: string | null = null;
  let locale = "fr";

  try {
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      locale = String(form.get("locale") ?? "fr");
      const file = form.get("cv");
      if (file instanceof File && file.size > 0) {
        const bytes = await readFileBytes(file);
        assertPdf(bytes, file.name, file.type || "application/pdf");
        pdfBase64 = Buffer.from(bytes).toString("base64");
      }
    } else {
      const body = (await request.json().catch(() => ({}))) as { locale?: string };
      locale = body.locale === "en" ? "en" : "fr";
    }

    if (!pdfBase64 && student.cvDocumentId) {
      const doc = await db.document.findUnique({ where: { id: student.cvDocumentId } });
      if (doc && doc.userId === user.id) {
        const bytes = await readDocumentBytes(doc.storageKey);
        pdfBase64 = Buffer.from(bytes).toString("base64");
      }
    }
  } catch (error) {
    if (error instanceof FileValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: "invalid input" }, { status: 400 });
  }

  if (!pdfBase64) {
    return NextResponse.json({ error: "no CV provided" }, { status: 400 });
  }

  try {
    const analysis = await analyzeCv({
      pdfBase64,
      mimeType: "application/pdf",
      locale,
      extraProfile: profileText(student),
    });
    if (!analysis) {
      return NextResponse.json({ error: "gemini not configured (GEMINI_API_KEY)" }, { status: 503 });
    }
    return NextResponse.json({ analysis });
  } catch {
    return NextResponse.json({ error: "analysis failed" }, { status: 502 });
  }
}
