"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth/session";
import { hashPassword, passwordSchema, verifyPassword } from "@/lib/auth/password";
import { ROLE_HOME } from "@/lib/auth/config";
import { getT } from "@/i18n/server";

export type ChangePasswordState = { error?: string };

const schema = z.object({
  current: z.string().min(1),
  next: passwordSchema,
  confirm: z.string(),
});

export async function changePasswordAction(_prev: ChangePasswordState, formData: FormData): Promise<ChangePasswordState> {
  const t = await getT();
  const user = await getCurrentUser();
  if (!user) redirect("/api/auth/logout?expired=1");

  const parsed = schema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { error: `${t("auth.change.rules")}` };
  const { current, next, confirm } = parsed.data;
  if (next !== confirm) return { error: t("auth.change.mismatch") };
  if (next === current) return { error: t("auth.change.same") };

  const row = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { passwordHash: true } });
  if (!(await verifyPassword(current, row.passwordHash))) return { error: t("auth.change.wrongCurrent") };

  await db.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(next), mustChangePassword: false },
  });
  redirect(ROLE_HOME[user.role]);
}
