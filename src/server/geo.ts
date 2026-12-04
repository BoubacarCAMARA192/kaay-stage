import "server-only";
import { db } from "@/lib/db";

export async function resolveCity(
  countryId: string | null | undefined,
  cityName: string | null | undefined,
): Promise<string | null> {
  const name = cityName?.trim();
  if (!countryId || !name) return null;

  const existing = await db.city.findFirst({
    where: {
      countryId,
      name: { equals: name, mode: "insensitive" },
    },
    select: { id: true },
  });
  if (existing) return existing.id;

  const created = await db.city.create({
    data: { countryId, name },
    select: { id: true },
  });
  return created.id;
}
