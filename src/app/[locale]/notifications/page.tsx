import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { db } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { getCurrentUser } from "@/server/auth/session";
import {
  markAllNotificationsReadAction,
  markNotificationReadAction,
} from "@/server/notifications/actions";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "notifications" });
  return { title: t("title") };
}

export default async function NotificationsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const user = await getCurrentUser();
  if (!user) redirect(`/${locale}/login`);

  const t = await getTranslations("notifications");
  const notifications = await db.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 100,
  });

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-slate-900">{t("title")}</h1>
        <form action={markAllNotificationsReadAction}>
          <Button type="submit" variant="outline" size="sm">
            {t("markAllRead")}
          </Button>
        </form>
      </div>

      {notifications.length === 0 ? (
        <Card>
          <p className="text-sm text-slate-500">{t("empty")}</p>
        </Card>
      ) : (
        <div className="space-y-2">
          {notifications.map((notification) => {
            let offerId: string | undefined;
            try {
              const data = notification.data ? JSON.parse(notification.data) : null;
              offerId = typeof data?.offerId === "string" ? data.offerId : undefined;
            } catch {
              offerId = undefined;
            }

            return (
              <Card
                key={notification.id}
                className={notification.readAt ? "opacity-70" : "border-emerald-200"}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge tone={notification.readAt ? "neutral" : "green"}>
                        {t(notification.type)}
                      </Badge>
                      <p className="font-semibold text-slate-900">{notification.title}</p>
                    </div>
                    <p className="mt-1 text-sm text-slate-700">{notification.body}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {formatDateTime(notification.createdAt, locale)}
                    </p>
                    {offerId ? (
                      <Link
                        href={`/offers`}
                        className="mt-2 inline-block text-xs font-medium text-emerald-700"
                      >
                        Voir les stages →
                      </Link>
                    ) : null}
                  </div>
                  {!notification.readAt ? (
                    <form action={markNotificationReadAction}>
                      <input type="hidden" name="id" value={notification.id} />
                      <Button type="submit" variant="ghost" size="sm">
                        {t("markRead")}
                      </Button>
                    </form>
                  ) : null}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
