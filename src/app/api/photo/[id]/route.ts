import { db } from "@/lib/db";
import { readDocumentBytes } from "@/server/storage";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const document = await db.document.findUnique({ where: { id } });
  if (!document || !document.mimeType.startsWith("image/")) {
    return new Response("not found", { status: 404 });
  }

  try {
    const bytes = await readDocumentBytes(document.storageKey);
    return new Response(new Uint8Array(bytes), {
      headers: {
        "Content-Type": document.mimeType,
        "Cache-Control": "public, max-age=300",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch {
    return new Response("not found", { status: 404 });
  }
}
