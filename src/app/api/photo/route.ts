import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/server/auth/session";
import { FileValidationError, saveImageDocument } from "@/server/storage";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const form = await request.formData();
  const file = form.get("photo");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "no image" }, { status: 400 });
  }

  try {
    const saved = await saveImageDocument({ user, kind: "LOGO", file });
    const photoUrl = `/api/photo/${saved.id}`;

    if (user.role === "STUDENT") {
      await db.student.updateMany({ where: { userId: user.id }, data: { photoUrl } });
    }

    return NextResponse.json({ photoUrl, id: saved.id, mimeType: saved.mimeType });
  } catch (error) {
    if (error instanceof FileValidationError) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    return NextResponse.json({ error: "upload failed" }, { status: 500 });
  }
}
