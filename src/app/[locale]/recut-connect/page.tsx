import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import Link from "next/link";
import Image from "next/image";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { buttonVariants } from "@/components/ui/button";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/server/auth/session";
import { PhotoUpload } from "@/components/student/photo-upload";
import { RecutConnectForm } from "@/components/recut-connect-form";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "recutConnect" });
  return { title: t("title") };
}

export default async function RecutConnectPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("recutConnect");

  const [user, students] = await Promise.all([
    getCurrentUser(),
    db.student.findMany({
      where: { user: { status: "ACTIVE" } },
      orderBy: { createdAt: "desc" },
      include: { user: true, country: true, city: true },
    }),
  ]);

  const myStudent =
    user?.role === "STUDENT" ? await db.student.findUnique({ where: { userId: user.id } }) : null;

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">RECUT CONNECT</h1>
        <p className="mt-2 text-slate-600">{t("intro")}</p>
      </div>

      {user?.role === "STUDENT" && myStudent ? (
        <Card className="space-y-4">
          <h2 className="text-lg font-semibold text-slate-900">{t("myProfile")}</h2>
          <PhotoUpload currentUrl={myStudent.photoUrl} />
          <RecutConnectForm student={myStudent} locale={locale} />
        </Card>
      ) : (
        <Card className="space-y-2">
          <p className="text-sm text-slate-600">{t("loginToJoin")}</p>
          <Link href={`/${locale}/register?role=student`} className={buttonVariants({ size: "sm" })}>
            {t("join")}
          </Link>
        </Card>
      )}

      {students.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
          {t("empty")}
        </p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {students.map((student) => {
            const location = [student.city?.name, student.country?.name].filter(Boolean).join(", ");
            const connectHref =
              student.linkedinUrl ??
              (student.user.email ? `mailto:${student.user.email}` : undefined);
            return (
              <Card key={student.id} className="space-y-3">
                <div className="flex items-center gap-3">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-full bg-slate-100">
                    {student.photoUrl ? (
                      <Image src={student.photoUrl} alt={`${student.firstName} ${student.lastName}`} width={56} height={56} className="h-full w-full object-cover" unoptimized />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-lg font-bold text-emerald-800">
                        {(student.firstName[0] ?? "").toUpperCase()}
                        {(student.lastName[0] ?? "").toUpperCase()}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-semibold text-slate-900">
                      {student.firstName} {student.lastName}
                    </h2>
                    <p className="text-sm text-slate-600">{student.formation ?? "—"}</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Badge tone="neutral">{t(`level.${student.level}`)}</Badge>
                  {student.filiere ? <Badge tone="neutral">{student.filiere}</Badge> : null}
                  {student.university ? <Badge tone="neutral">{student.university}</Badge> : null}
                  {student.graduationYear ? <Badge tone="neutral">{student.graduationYear}</Badge> : null}
                </div>

                <dl className="grid gap-1 text-xs text-slate-600">
                  {location ? (
                    <div>
                      <dt className="font-medium text-slate-500">{t("location")}</dt>
                      <dd>{location}</dd>
                    </div>
                  ) : null}
                  {student.bio ? (
                    <div>
                      <dt className="font-medium text-slate-500">{t("bio")}</dt>
                      <dd className="line-clamp-3">{student.bio}</dd>
                    </div>
                  ) : null}
                  {student.linkedinUrl ? (
                    <div>
                      <dt className="font-medium text-slate-500">LinkedIn</dt>
                      <dd className="break-words">{student.linkedinUrl}</dd>
                    </div>
                  ) : null}
                  {student.portfolioUrl ? (
                    <div>
                      <dt className="font-medium text-slate-500">Portfolio</dt>
                      <dd className="break-words">{student.portfolioUrl}</dd>
                    </div>
                  ) : null}
                </dl>

                {connectHref ? (
                  <a
                    href={connectHref}
                    target={connectHref.startsWith("http") ? "_blank" : undefined}
                    rel="noopener noreferrer"
                    className={buttonVariants({ size: "sm", className: "w-full" })}
                  >
                    RECUT CONNECT
                  </a>
                ) : null}
              </Card>
            );
          })}
        </div>
      )}

      <div className="text-sm">
        <Link href={`/${locale}/register?role=student`} className="font-semibold text-emerald-700 hover:text-emerald-900">
          {t("join")}
        </Link>
      </div>
    </div>
  );
}
