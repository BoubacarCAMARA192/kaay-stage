import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/server/auth/session";

export const dynamic = "force-dynamic";

async function ownedCv(id: string, userId: string) {
  return db.generatedCv.findFirst({ where: { id, userId } });
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "STUDENT") return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const existing = await ownedCv(id, user.id);
  if (!existing) return NextResponse.json({ error: "not found" }, { status: 404 });

  const body = (await request.json().catch(() => ({}))) as { contenu?: unknown; nom?: unknown };
  const contenu = typeof body.contenu === "string" ? body.contenu.slice(0, 30000) : existing.contenu;
  if (!contenu.trim()) return NextResponse.json({ error: "empty" }, { status: 400 });
  const nom = typeof body.nom === "string" ? body.nom.slice(0, 200) : existing.nom;

  const updated = await db.generatedCv.update({ where: { id }, data: { contenu, nom } });
  return NextResponse.json({ cv: updated });
}

export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getCurrentUser();
  if (!user || user.role !== "STUDENT") return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const { id } = await params;
  const existing = await ownedCv(id, user.id);
  if (!existing) return NextResponse.json({ error: "not found" }, { status: 404 });
  await db.generatedCv.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
