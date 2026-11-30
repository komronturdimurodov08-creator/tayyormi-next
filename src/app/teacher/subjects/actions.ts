"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { getT } from "@/i18n/server";
import type { TFunction } from "@/i18n";
import { AccessError, assertSubject, assertTopic, CONTROL_KINDS } from "@/lib/teacher";

export type Result = { ok: boolean; error?: string };

function fail(e: unknown, t: TFunction): Result {
  if (e instanceof AccessError || e instanceof z.ZodError) {
    return { ok: false, error: t(e instanceof z.ZodError ? (e.issues[0]?.message ?? "Xatolik") : e.message) };
  }
  console.error(e);
  return { ok: false, error: t("Saqlab bo'lmadi. Qayta urinib ko'ring.") };
}

const name = z.string().trim().min(2, "Kamida 2 belgi").max(200);
const controlKind = z.enum(CONTROL_KINDS);

// ───────────── Fan ─────────────

export async function createSubjectAction(_p: Result, fd: FormData): Promise<Result> {
  const user = await requireRole("TEACHER");
  const t = await getT();
  const parsed = name.safeParse(fd.get("name"));
  if (!parsed.success) return { ok: false, error: t(parsed.error.issues[0]?.message ?? "Xatolik") };
  const subject = await db.subject.create({
    data: { name: parsed.data, structureId: user.structureId, createdById: user.id },
  });
  revalidatePath("/teacher", "layout");
  redirect(`/teacher/subjects/${subject.id}`);
}

export async function renameSubjectAction(subjectId: string, newName: string): Promise<Result> {
  const user = await requireRole("TEACHER");
  const t = await getT();
  try {
    await assertSubject(user, subjectId);
    await db.subject.update({ where: { id: subjectId }, data: { name: name.parse(newName) } });
  } catch (e) {
    return fail(e, t);
  }
  revalidatePath("/teacher", "layout");
  return { ok: true };
}

export async function deleteSubjectAction(subjectId: string): Promise<Result> {
  const user = await requireRole("TEACHER");
  const t = await getT();
  try {
    await assertSubject(user, subjectId);
    await db.subject.delete({ where: { id: subjectId } });
  } catch (e) {
    return fail(e, t);
  }
  revalidatePath("/teacher", "layout");
  redirect("/teacher/subjects");
}

/** Nazorat sanalari: bo'sh qoldirilgan sana o'chiriladi. */
export async function saveControlDatesAction(_p: Result, fd: FormData): Promise<Result> {
  const user = await requireRole("TEACHER");
  const t = await getT();
  try {
    const subjectId = z.string().parse(fd.get("subjectId"));
    await assertSubject(user, subjectId);
    for (const kind of CONTROL_KINDS) {
      const raw = String(fd.get(kind) ?? "").trim();
      if (!raw) {
        await db.controlEvent.deleteMany({ where: { subjectId, kind } });
        continue;
      }
      const date = new Date(`${raw}T00:00:00Z`);
      if (Number.isNaN(date.getTime())) throw new z.ZodError([]);
      await db.controlEvent.upsert({
        where: { subjectId_kind: { subjectId, kind } },
        update: { date },
        create: { subjectId, kind, date },
      });
    }
  } catch (e) {
    return fail(e, t);
  }
  revalidatePath("/teacher", "layout");
  return { ok: true };
}

// ───────────── Mavzular ─────────────

export async function createTopicAction(_p: Result, fd: FormData): Promise<Result> {
  const user = await requireRole("TEACHER");
  const t = await getT();
  try {
    const subjectId = z.string().parse(fd.get("subjectId"));
    await assertSubject(user, subjectId);
    const title = name.parse(fd.get("title"));
    const kind = controlKind.parse(fd.get("controlKind"));
    const last = await db.topic.findFirst({ where: { subjectId }, orderBy: { order: "desc" }, select: { order: true } });
    await db.topic.create({ data: { subjectId, title, controlKind: kind, order: (last?.order ?? 0) + 1 } });
  } catch (e) {
    return fail(e, t);
  }
  revalidatePath("/teacher", "layout");
  return { ok: true };
}

export async function updateTopicAction(topicId: string, data: { title?: string; controlKind?: string }): Promise<Result> {
  const user = await requireRole("TEACHER");
  const t = await getT();
  try {
    await assertTopic(user, topicId);
    await db.topic.update({
      where: { id: topicId },
      data: {
        ...(data.title !== undefined && { title: name.parse(data.title) }),
        ...(data.controlKind !== undefined && { controlKind: controlKind.parse(data.controlKind) }),
      },
    });
  } catch (e) {
    return fail(e, t);
  }
  revalidatePath("/teacher", "layout");
  return { ok: true };
}

/** Mavzuni bir pog'ona yuqori/pastga surish (qo'shni mavzu bilan tartib raqamini almashtiradi). */
export async function moveTopicAction(topicId: string, direction: "up" | "down"): Promise<Result> {
  const user = await requireRole("TEACHER");
  const t = await getT();
  try {
    const topic = await assertTopic(user, topicId);
    const neighbor = await db.topic.findFirst({
      where: {
        subjectId: topic.subjectId,
        order: direction === "up" ? { lt: topic.order } : { gt: topic.order },
      },
      orderBy: { order: direction === "up" ? "desc" : "asc" },
    });
    if (!neighbor) return { ok: true };
    // (subjectId, order) unikal — shuning uchun vaqtinchalik manfiy qiymat orqali almashtiramiz
    await db.$transaction([
      db.topic.update({ where: { id: topic.id }, data: { order: -1 } }),
      db.topic.update({ where: { id: neighbor.id }, data: { order: topic.order } }),
      db.topic.update({ where: { id: topic.id }, data: { order: neighbor.order } }),
    ]);
  } catch (e) {
    return fail(e, t);
  }
  revalidatePath("/teacher", "layout");
  return { ok: true };
}

export async function deleteTopicAction(topicId: string): Promise<Result> {
  const user = await requireRole("TEACHER");
  const t = await getT();
  try {
    await assertTopic(user, topicId);
    await db.topic.delete({ where: { id: topicId } });
  } catch (e) {
    return fail(e, t);
  }
  revalidatePath("/teacher", "layout");
  return { ok: true };
}
