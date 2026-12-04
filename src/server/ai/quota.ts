import { db } from "@/lib/db";

export const AI_DAILY_QUOTA = Number(process.env.AI_DAILY_QUOTA ?? "50");

function today(): Date {
  const now = new Date();
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
}

export async function checkAndConsumeAiQuota(userId: string): Promise<{ allowed: boolean; used: number; quota: number }> {
  const usageDate = today();
  const usage = await db.aiUsage.upsert({
    where: { userId_usageDate: { userId, usageDate } },
    create: { userId, usageDate, requestCount: 0 },
    update: {},
  });

  if (usage.requestCount >= AI_DAILY_QUOTA) {
    return { allowed: false, used: usage.requestCount, quota: AI_DAILY_QUOTA };
  }

  const updated = await db.aiUsage.update({
    where: { userId_usageDate: { userId, usageDate } },
    data: { requestCount: { increment: 1 } },
  });

  return { allowed: true, used: updated.requestCount, quota: AI_DAILY_QUOTA };
}

export async function recordAiMessage(userId: string, role: "user" | "assistant", message: string) {
  await db.aiMessage.create({ data: { userId, role, message: message.slice(0, 8000) } });
}

export async function getAiHistory(userId: string, take = 10) {
  const rows = await db.aiMessage.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take });
  return rows.reverse();
}
