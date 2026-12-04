import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Badge, statusTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import {
  reactivateUserAction,
  suspendUserAction,
} from "@/server/admin/actions";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "admin" });
  return { title: t("users") };
}

export default async function AdminUsersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("admin");

  const users = await db.user.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: { student: true, company: true },
  });

  return (
    <div className="space-y-4">
      <h1 className="text-3xl font-bold text-slate-900">{t("users")}</h1>
      <Card className="overflow-x-auto p-0">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3">E-mail</th>
              <th className="px-4 py-3">Profil</th>
              <th className="px-4 py-3">Rôle</th>
              <th className="px-4 py-3">Statut</th>
              <th className="px-4 py-3">Inscription</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((user) => (
              <tr key={user.id}>
                <td className="px-4 py-3 font-medium text-slate-900">{user.email}</td>
                <td className="px-4 py-3 text-slate-600">
                  {user.student
                    ? `${user.student.firstName} ${user.student.lastName}`
                    : user.company?.name ?? "—"}
                </td>
                <td className="px-4 py-3">
                  <Badge tone="neutral">{user.role}</Badge>
                </td>
                <td className="px-4 py-3">
                  <Badge tone={statusTone[user.status]}>{user.status}</Badge>
                </td>
                <td className="px-4 py-3 text-slate-600">
                  {formatDate(user.createdAt, locale)}
                </td>
                <td className="px-4 py-3">
                  {user.role === "ADMIN" ? null : user.status === "SUSPENDED" ? (
                    <form action={reactivateUserAction}>
                      <input type="hidden" name="userId" value={user.id} />
                      <Button type="submit" variant="outline" size="sm">
                        {t("reactivateUser")}
                      </Button>
                    </form>
                  ) : (
                    <form action={suspendUserAction}>
                      <input type="hidden" name="userId" value={user.id} />
                      <Button type="submit" variant="danger" size="sm">
                        {t("suspendUser")}
                      </Button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  );
}
