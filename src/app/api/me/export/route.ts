import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/server/auth/session";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const [student, company, notifications, documents, favorites] = await Promise.all([
    db.student.findUnique({
      where: { userId: user.id },
      include: {
        applications: {
          include: { offer: { select: { title: true, slug: true, company: { select: { name: true } } } } },
        },
      },
    }),
    db.company.findUnique({ where: { userId: user.id } }),
    db.notification.findMany({ where: { userId: user.id } }),
    db.document.findMany({
      where: { userId: user.id },
      select: {
        id: true,
        kind: true,
        originalName: true,
        mimeType: true,
        sizeBytes: true,
        createdAt: true,
      },
    }),
    db.favorite.findMany({
      where: { student: { userId: user.id } },
      include: { offer: { select: { title: true, slug: true } } },
    }),
  ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    account: {
      id: user.id,
      email: user.email,
      role: user.role,
      locale: user.locale,
      timezone: user.timezone,
      countryId: user.countryId,
      cityId: user.cityId,
      consentGivenAt: user.consentGivenAt,
      createdAt: user.createdAt,
    },
    student,
    company,
    favorites,
    notifications,
    documents,
  };

  return new NextResponse(JSON.stringify(payload, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": 'attachment; filename="kaay-stage-data-export.json"',
      "Cache-Control": "private, no-store",
    },
  });
}
