import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/server/auth/session";
import { readFileBytes } from "@/server/storage";

export const dynamic = "force-dynamic";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp", "image/gif"];

function isImage(bytes: Uint8Array, mimeType: string): boolean {
  if (!IMAGE_TYPES.includes(mimeType)) return false;
  const isPng = bytes[0] === 0x89 && bytes[1] === 0x50;
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8;
  const isWebp = bytes.length > 11 && bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50;
  const isGif = bytes[0] === 0x47 && bytes[1] === 0x49 && bytes[2] === 0x46;
  return isPng || isJpeg || isWebp || isGif;
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401 });

  const form = await request.formData();
  const file = form.get("photo");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "no image" }, { status: 400 });
  }

  const mimeType = file.type || "image/png";
  const bytes = await readFileBytes(file);
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_IMAGE_BYTES) {
    return NextResponse.json({ error: "image size" }, { status: 400 });
  }
  if (!isImage(bytes, mimeType)) {
    return NextResponse.json({ error: "unsupported image type" }, { status: 400 });
  }

  const dataUrl = `data:${mimeType};base64,${Buffer.from(bytes).toString("base64")}`;

  if (user.role === "STUDENT") {
    await db.student.updateMany({ where: { userId: user.id }, data: { photoUrl: dataUrl } });
  }

  return NextResponse.json({ photoUrl: dataUrl });
}
