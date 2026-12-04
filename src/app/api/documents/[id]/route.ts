import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/server/auth/session";
import { readDocumentBytes, sanitizeFilename } from "@/server/storage";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  const document = await db.document.findUnique({ where: { id } });
  if (!document) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  let allowed = user.role === "ADMIN" || document.userId === user.id;

  if (!allowed && user.role === "COMPANY") {
    const company = await db.company.findUnique({ where: { userId: user.id } });
    if (company) {
      const application = await db.application.findFirst({
        where: {
          offer: { companyId: company.id },
          OR: [
            { cvDocumentId: document.id },
            { coverLetterDocumentId: document.id },
          ],
        },
        select: { id: true },
      });
      allowed = Boolean(application);
    }
  }

  if (!allowed) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    const bytes = await readDocumentBytes(document.storageKey);
    const filename = sanitizeFilename(document.originalName);
    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "private, no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
