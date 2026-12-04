import { db } from "@/lib/db";
import { getCurrentUser } from "@/server/auth/session";
import { cvTextToPdf } from "@/server/cv/pdf";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "STUDENT") {
    return new Response("unauthorized", { status: 401 });
  }

  const { id } = await params;
  const cv = await db.generatedCv.findFirst({ where: { id, userId: user.id } });
  if (!cv) return new Response("not found", { status: 404 });

  const bytes = await cvTextToPdf("CURRICULUM VITAE", cv.contenu);
  const filename = `${(cv.nom ?? "cv").replace(/[^\w.-]+/g, "-").toLowerCase() || "cv"}.pdf`;

  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
