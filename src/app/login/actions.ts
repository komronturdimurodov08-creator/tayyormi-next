"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth/session";
import { verifyPassword } from "@/lib/auth/password";
import { ROLE_HOME } from "@/lib/auth/config";
import { getT } from "@/i18n/server";

export type LoginState = { error?: string; login?: string };

const loginSchema = z.object({
  login: z.string().trim().min(1),
  password: z.string().min(1),
  structure: z.string().default("customs"),
  next: z.string().optional(),
});

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const t = await getT();
  const parsed = loginSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: t("auth.errors.required") };
  const { login, password, structure, next } = parsed.data;

  const user = await db.user.findUnique({
    where: { login },
    include: { structure: { select: { code: true, isActive: true } } },
  });

  // Login yoki parol xato bo'lsa — bir xil xabar (qaysi biri xatoligini oshkor qilmaymiz)
  if (!user || !(await verifyPassword(password, user.passwordHash))) {
    return { error: t("auth.errors.invalid"), login };
  }
  if (user.isBlocked) return { error: t("auth.errors.blocked"), login };
  if (!user.structure.isActive) return { error: t("auth.errors.inactiveStructure"), login };
  // Admin istalgan tuzilma sahifasidan kira oladi; boshqalar faqat o'z tuzilmasidan
  if (user.role !== "ADMIN" && user.structure.code !== structure) {
    return { error: t("auth.errors.wrongStructure"), login };
  }

  const session = await getSession();
  session.userId = user.id;
  session.role = user.role;
  session.structureCode = user.structure.code;
  await session.save();

  if (user.mustChangePassword) redirect("/change-password");
  // «next» faqat o'z rolining bo'limiga ichki havola bo'lsa ishlatiladi (open redirect'dan himoya)
  const home = ROLE_HOME[user.role];
  redirect(next && next.startsWith(home) ? next : home);
}

export async function logoutAction() {
  const session = await getSession();
  session.destroy();
  redirect("/");
}
