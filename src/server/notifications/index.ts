import "server-only";
import { db } from "@/lib/db";
import type { NotificationType } from "@/generated/prisma/client";

export async function createNotification(opts: {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: unknown;
}) {
  return db.notification.create({
    data: {
      userId: opts.userId,
      type: opts.type,
      title: opts.title,
      body: opts.body,
      data: opts.data ? JSON.stringify(opts.data) : null,
    },
  });
}
