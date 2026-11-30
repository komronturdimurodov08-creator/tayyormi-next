"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { getT } from "@/i18n/server";
import { SLOTS } from "@/lib/schedule";
import type { ActionResult } from "../actions";

/**
 * Dars jadvali server action'lari (faqat ADMIN — o'quv bo'limi).
 * Har bir amal guruh va fan admin tuzilmasiga tegishli ekanini tekshiradi.
 */

const KINDS = ["LECTURE", "PRACTICE", "SEMINAR", "OTHER"] as const;

const base = z.object({
  groupId: z.string().min(1),
  slot: z.coerce.number().int().min(1).max(SLOTS.length),
  title: z.string().trim().min(2, "Dars nomi kamida 2 belgi").max(120),
  kind: z.enum(KINDS),
  room: z.string().trim().max(60).optional(),
  subjectId: z.string().optional(),
});

function revalidateSchedule() {
  revalidatePath("/admin/schedule");
  revalidatePath("/cadet/schedule");
  revalidatePath("/cadet");
}

async function checkRefs(structureId: string, groupId: string, subjectId?: string) {
  const group = await db.group.findFirst({ where: { id: groupId, structureId }, select: { id: true } });
  if (!group) throw new Error("Guruh topilmadi");
  if (!subjectId || subjectId === "none") return null;
  const subject = await db.subject.findFirst({ where: { id: subjectId, structureId }, select: { id: true } });
  if (!subject) throw new Error("Fan topilmadi");
  return subject.id;
}

/** Haftalik darsni qo'shish yoki tahrirlash. Bir kun va parada bitta haftalik dars bo'ladi. */
export async function saveLessonAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const admin = await requireRole("ADMIN");
  const t = await getT();
  const parsed = base
    .extend({ id: z.string().optional(), weekday: z.coerce.number().int().min(1).max(6) })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: t(parsed.error.issues[0]?.message ?? "Xatolik") };
  const { id, groupId, weekday, slot, title, kind, room } = parsed.data;

  try {
    const subjectId = await checkRefs(admin.structureId, groupId, parsed.data.subjectId);
    const data = { title, kind, room: room || null, subjectId, weekday, slot };
    const occupied = await db.lesson.findFirst({ where: { groupId, weekday, slot, date: null } });
    const existing = id ? await db.lesson.findFirst({ where: { id, groupId, date: null } }) : occupied;
    if (id && !existing) return { ok: false, error: t("Dars topilmadi") };
    if (existing && occupied && occupied.id !== existing.id) {
      return { ok: false, error: t("Bu kun va parada boshqa dars bor") };
    }
    if (existing) await db.lesson.update({ where: { id: existing.id }, data });
    else await db.lesson.create({ data: { ...data, groupId } });
  } catch (e) {
    return { ok: false, error: e instanceof Error ? t(e.message) : t("Saqlab bo'lmadi") };
  }
  revalidateSchedule();
  return { ok: true };
}

/** Bir martalik o'zgarish: shu sana va parada haftalik dars o'rnini bosadi (yoki bekor qiladi). */
export async function saveChangeAction(_prev: ActionResult, formData: FormData): Promise<ActionResult> {
  const admin = await requireRole("ADMIN");
  const t = await getT();
  const parsed = base
    .extend({
      date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Sanani tanlang"),
      note: z.string().trim().max(160).optional(),
      cancelled: z.literal("on").optional(),
    })
    .safeParse(Object.fromEntries(formData));
  if (!parsed.success) return { ok: false, error: t(parsed.error.issues[0]?.message ?? "Xatolik") };
  const { groupId, date, slot, title, kind, room, note, cancelled } = parsed.data;

  const [y, m, d] = date.split("-").map(Number);
  const day = new Date(Date.UTC(y, m - 1, d));
  const weekday = ((day.getUTCDay() + 6) % 7) + 1;
  if (weekday === 7) return { ok: false, error: t("Yakshanba — dam olish kuni") };

  try {
    const subjectId = await checkRefs(admin.structureId, groupId, parsed.data.subjectId);
    await db.$transaction([
      db.lesson.deleteMany({ where: { groupId, date: day, slot } }),
      db.lesson.create({
        data: {
          groupId,
          subjectId,
          title,
          kind,
          room: room || null,
          weekday,
          slot,
          date: day,
          isChanged: true,
          isCancelled: cancelled === "on",
          note: note || null,
        },
      }),
    ]);
  } catch (e) {
    return { ok: false, error: e instanceof Error ? t(e.message) : t("Saqlab bo'lmadi") };
  }
  revalidateSchedule();
  return { ok: true };
}

export async function deleteLessonAction(id: string): Promise<ActionResult> {
  const admin = await requireRole("ADMIN");
  const t = await getT();
  const lesson = await db.lesson.findFirst({ where: { id, group: { structureId: admin.structureId } } });
  if (!lesson) return { ok: false, error: t("Dars topilmadi") };
  await db.lesson.delete({ where: { id } });
  revalidateSchedule();
  return { ok: true };
}

/** Boshqa guruh jadvalini nusxalash (faqat haftalik darslar). Maqsad guruhning haftalik jadvali almashtiriladi. */
export async function copyScheduleAction(fromGroupId: string, toGroupId: string): Promise<ActionResult> {
  const admin = await requireRole("ADMIN");
  const t = await getT();
  if (fromGroupId === toGroupId) return { ok: false, error: t("Boshqa guruhni tanlang") };
  const groups = await db.group.findMany({
    where: { id: { in: [fromGroupId, toGroupId] }, structureId: admin.structureId },
    select: { id: true },
  });
  if (groups.length !== 2) return { ok: false, error: t("Guruh topilmadi") };
  const source = await db.lesson.findMany({ where: { groupId: fromGroupId, date: null } });
  if (!source.length) return { ok: false, error: t("Tanlangan guruhda jadval yo'q") };
  await db.$transaction([
    db.lesson.deleteMany({ where: { groupId: toGroupId, date: null } }),
    db.lesson.createMany({
      data: source.map((l) => ({
        groupId: toGroupId,
        subjectId: l.subjectId,
        title: l.title,
        kind: l.kind,
        room: l.room,
        weekday: l.weekday,
        slot: l.slot,
      })),
    }),
  ]);
  revalidateSchedule();
  return { ok: true };
}
