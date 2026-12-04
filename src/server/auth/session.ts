import "server-only";
import { cookies } from "next/headers";
import { db } from "@/lib/db";
import { env } from "@/lib/env";
import { signSession, verifySession } from "./jwt";
import type { Role, User } from "@/generated/prisma/client";

export const SESSION_COOKIE = "kaay_session";

export async function createSession(user: User): Promise<void> {
  const maxAge = env.sessionMaxAgeDays * 24 * 60 * 60;
  const token = await signSession(
    {
      sub: user.id,
      role: user.role,
      email: user.email,
      version: user.sessionVersion,
    },
    maxAge,
  );
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge,
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export async function getSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return verifySession(token);
}

export async function getCurrentUser(): Promise<User | null> {
  const session = await getSession();
  if (!session) return null;
  const user = await db.user.findUnique({ where: { id: session.sub } });
  if (!user) return null;
  if (user.status === "DELETED" || user.status === "SUSPENDED") return null;
  if (user.sessionVersion !== session.version) return null;
  return user;
}

export async function requireUser(): Promise<User> {
  const user = await getCurrentUser();
  if (!user) throw new Error("Unauthorized");
  return user;
}

export async function requireRole(...roles: Role[]): Promise<User> {
  const user = await requireUser();
  if (!roles.includes(user.role)) throw new Error("Forbidden");
  return user;
}

export async function requireStudent(): Promise<User> {
  return requireRole("STUDENT");
}

export async function requireCompany(): Promise<User> {
  return requireRole("COMPANY");
}

export async function requireAdmin(): Promise<User> {
  return requireRole("ADMIN");
}
