"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { getT } from "@/i18n/server";
import { validateGroupName } from "@/lib/groups";
import { generateTempPassword, hashPassword, passwordSchema } from "@/lib/auth/password";

/**
 * Admin server action'lari. Har biri requireRole("ADMIN") bilan boshlanadi
 * va faqat adminning o'z tuzilmasidagi yozuvlar bilan ishlaydi.
 */

export type ActionResult = { ok: boolean; error?: string; tempPassword?: string; login?: string };

const loginRule = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9._-]{3,32}$/, "Login: 3–32 belgi, faqat lotin harflari, raqam, . _ -");

const userSchema = z.object({
  fullName: z.string().trim().min(3, "F.I.Sh. kamida 3 belgi").max(120),
  role: z.enum(["TEACHER", "CADET"], { message: "Rolni tanlang" }),
  groupId: z.string().optional(),
});

function revalidateAdmin() {
  revalidatePath("/admin", "layout");
}

/** Guruh shu tuzilmaga tegishli ekanini tekshiradi; kursant bo'lmasa guruh olib tashlanadi. */
async function resolveGroup(structureId: string, role: string, groupId?: string) {
  if (role !== "CADET" || !groupId || groupId === "none") return null;
  const group = await db.group.findFirst({ where: { id: groupId, structureId }, select: { id: true } });
  if (!group) throw new Error("Guruh topilmadi");
  return group.id;
}

export async function createUserAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const admin = await requireRole("ADMIN");
  const t = await getT();
  const parsed = userSchema
    .extend({ login: loginRule, password: z.union([z.literal(""), passwordSchema]).optional() })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: t(parsed.error.issues[0]?.message ?? "Xatolik") };
  const { fullName, login, role, groupId, password } = parsed.data;

  const tempPassword = password || generateTempPassword();
  try {
    await db.user.create({
      data: {
        fullName,
        login,
        role,
        structureId: admin.structureId,
        groupId: await resolveGroup(admin.structureId, role, groupId),
        passwordHash: await hashPassword(tempPassword),
        mustChangePassword: true,
      },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { ok: false, error: t("«{login}» logini band", { login }) };
    }
    return { ok: false, error: e instanceof Error ? t(e.message) : t("Saqlab bo'lmadi") };
  }
  revalidateAdmin();
  return { ok: true, tempPassword, login };
}

export async function updateUserAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const admin = await requireRole("ADMIN");
  const t = await getT();
  // Loginni faqat admin o'zgartiradi. Parolni har kim o'zi almashtiradi, admin esa tiklay oladi.
  const parsed = userSchema.extend({ id: z.string(), login: loginRule }).safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: t(parsed.error.issues[0]?.message ?? "Xatolik") };
  const { id, fullName, login, role, groupId } = parsed.data;

  const target = await db.user.findFirst({ where: { id, structureId: admin.structureId } });
  if (!target) return { ok: false, error: t("Foydalanuvchi topilmadi") };
  if (target.role === "ADMIN") return { ok: false, error: t("Administrator akkauntini bu yerda tahrirlab bo'lmaydi") };

  try {
    await db.user.update({
      where: { id },
      data: { fullName, login, role, groupId: await resolveGroup(admin.structureId, role, groupId) },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { ok: false, error: t("«{login}» logini band", { login }) };
    }
    return { ok: false, error: e instanceof Error ? t(e.message) : t("Saqlab bo'lmadi") };
  }
  revalidateAdmin();
  return { ok: true };
}

/** Admin faqat o'z loginini shu yerdan o'zgartiradi (boshqa adminlarga tegmaydi). */
export async function changeOwnLoginAction(newLogin: string): Promise<ActionResult> {
  const admin = await requireRole("ADMIN");
  const t = await getT();
  const parsed = loginRule.safeParse(newLogin);
  if (!parsed.success) return { ok: false, error: t(parsed.error.issues[0]?.message ?? "Xatolik") };
  try {
    await db.user.update({ where: { id: admin.id }, data: { login: parsed.data } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { ok: false, error: t("«{login}» logini band", { login: parsed.data }) };
    }
    return { ok: false, error: t("Saqlab bo'lmadi") };
  }
  revalidateAdmin();
  return { ok: true, login: parsed.data };
}

export async function resetPasswordAction(userId: string): Promise<ActionResult> {
  const admin = await requireRole("ADMIN");
  const t = await getT();
  const target = await db.user.findFirst({ where: { id: userId, structureId: admin.structureId } });
  if (!target) return { ok: false, error: t("Foydalanuvchi topilmadi") };
  if (target.id === admin.id) return { ok: false, error: t("O'z parolingizni «Parolni almashtirish» sahifasida o'zgartiring") };

  const tempPassword = generateTempPassword();
  await db.user.update({
    where: { id: userId },
    data: { passwordHash: await hashPassword(tempPassword), mustChangePassword: true },
  });
  revalidateAdmin();
  return { ok: true, tempPassword, login: target.login };
}

export async function toggleBlockAction(userId: string): Promise<ActionResult> {
  const admin = await requireRole("ADMIN");
  const t = await getT();
  const target = await db.user.findFirst({ where: { id: userId, structureId: admin.structureId } });
  if (!target) return { ok: false, error: t("Foydalanuvchi topilmadi") };
  if (target.role === "ADMIN") return { ok: false, error: t("Administratorni bloklab bo'lmaydi") };

  await db.user.update({ where: { id: userId }, data: { isBlocked: !target.isBlocked } });
  revalidateAdmin();
  return { ok: true };
}

// ───────────── Guruhlar ─────────────

const groupName = z.string().trim().min(2, "Guruh nomi kamida 2 belgi").max(40);

export async function createGroupAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const admin = await requireRole("ADMIN");
  const t = await getT();
  const parsed = groupName.safeParse(formData.get("name"));
  if (!parsed.success) return { ok: false, error: t(parsed.error.issues[0]?.message ?? "Xatolik") };
  const invalid = validateGroupName(parsed.data);
  if (invalid) return { ok: false, error: t(invalid) };
  try {
    await db.group.create({ data: { name: parsed.data, structureId: admin.structureId } });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      return { ok: false, error: t("«{name}» guruhi mavjud", { name: parsed.data }) };
    }
    throw e;
  }
  revalidateAdmin();
  return { ok: true };
}

export async function deleteGroupAction(groupId: string): Promise<ActionResult> {
  const admin = await requireRole("ADMIN");
  const t = await getT();
  const group = await db.group.findFirst({ where: { id: groupId, structureId: admin.structureId } });
  if (!group) return { ok: false, error: t("Guruh topilmadi") };
  // Kursantlar o'chirilmaydi — faqat guruhsiz qoladi (onDelete: SetNull)
  await db.group.delete({ where: { id: groupId } });
  revalidateAdmin();
  return { ok: true };
}

export async function assignCadetsAction(groupId: string, userIds: string[]): Promise<ActionResult> {
  const admin = await requireRole("ADMIN");
  const t = await getT();
  const group = await db.group.findFirst({ where: { id: groupId, structureId: admin.structureId } });
  if (!group) return { ok: false, error: t("Guruh topilmadi") };
  const ids = z.array(z.string()).max(500).parse(userIds);
  await db.user.updateMany({
    where: { id: { in: ids }, structureId: admin.structureId, role: "CADET" },
    data: { groupId },
  });
  revalidateAdmin();
  return { ok: true };
}

export async function removeFromGroupAction(userId: string): Promise<ActionResult> {
  const admin = await requireRole("ADMIN");
  await db.user.updateMany({ where: { id: userId, structureId: admin.structureId }, data: { groupId: null } });
  revalidateAdmin();
  return { ok: true };
}
