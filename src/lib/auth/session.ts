import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getIronSession } from "iron-session";
import type { Role } from "@prisma/client";
import { db } from "@/lib/db";
import { ROLE_HOME, sessionOptions, type SessionData } from "./config";

export async function getSession() {
  return getIronSession<SessionData>(await cookies(), sessionOptions);
}

/**
 * Joriy foydalanuvchini bazadan oladi.
 * Sessiya bo'lsa ham, foydalanuvchi o'chirilgan yoki bloklangan bo'lsa — null.
 */
export async function getCurrentUser() {
  const session = await getSession();
  if (!session.userId) return null;
  const user = await db.user.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      login: true,
      fullName: true,
      role: true,
      isBlocked: true,
      mustChangePassword: true,
      structureId: true,
      groupId: true,
      structure: { select: { code: true, name: true } },
      group: { select: { name: true } },
    },
  });
  if (!user || user.isBlocked) return null;
  return user;
}

export type CurrentUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

/**
 * Server tomonida rolni tekshirish. Har bir himoyalangan sahifa va server action
 * shu funksiyani chaqiradi — faqat UI'da yashirish yetarli emas.
 */
export async function requireRole(...roles: Role[]): Promise<CurrentUser> {
  const user = await getCurrentUser();
  // Sessiya eskirgan yoki akkaunt bloklangan: cookie o'chiriladi (route handler orqali)
  if (!user) redirect("/api/auth/logout?expired=1");
  if (user.mustChangePassword) redirect("/change-password");
  if (!roles.includes(user.role)) redirect(ROLE_HOME[user.role]);
  return user;
}
