import "server-only";
import type { Lesson } from "@prisma/client";
import { db } from "@/lib/db";

import { LESSON_MINUTES, SLOTS, toMin } from "./schedule-shared";

export { SLOTS, LESSON_MINUTES, slotEnd, KIND_STYLE } from "./schedule-shared";
export const MIN_SLOTS = 4;

/** Mahalliy sana -> "YYYY-MM-DD". */
export function ymd(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** "YYYY-MM-DD" -> mahalliy yarim tun. Noto'g'ri bo'lsa — bugun. */
export function parseYmd(s: string | undefined) {
  const m = s?.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const now = new Date();
  if (!m) return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? new Date(now.getFullYear(), now.getMonth(), now.getDate()) : d;
}

export function addDays(d: Date, n: number) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
}

/** Haftaning dushanbasi. */
export function mondayOf(d: Date) {
  const wd = (d.getDay() + 6) % 7; // dush = 0
  return addDays(d, -wd);
}

/** 1 = dushanba ... 7 = yakshanba */
export const isoWeekday = (d: Date) => ((d.getDay() + 6) % 7) + 1;

/** Joriy para (hozir davom etayotgan) yoki null. */
export function currentSlot(now = new Date()) {
  const min = now.getHours() * 60 + now.getMinutes();
  return SLOTS.find((s) => min >= toMin(s.start) && min < toMin(s.start) + LESSON_MINUTES)?.n ?? null;
}

export type LessonSet = { weekly: Lesson[]; overrides: Map<string, Lesson> };

/** Guruhning haftalik darslari + [from, to] oralig'idagi bir martalik o'zgarishlar. */
export async function loadLessons(groupId: string, from: Date, to: Date): Promise<LessonSet> {
  const [weekly, dated] = await Promise.all([
    db.lesson.findMany({ where: { groupId, date: null }, orderBy: [{ weekday: "asc" }, { slot: "asc" }] }),
    db.lesson.findMany({
      where: {
        groupId,
        date: { gte: new Date(Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())), lte: new Date(Date.UTC(to.getFullYear(), to.getMonth(), to.getDate())) },
      },
    }),
  ]);
  const overrides = new Map<string, Lesson>();
  for (const l of dated) overrides.set(`${l.date!.toISOString().slice(0, 10)}#${l.slot}`, l);
  return { weekly, overrides };
}

/** Berilgan kun va para uchun amaldagi dars: bir martalik o'zgarish > haftalik. */
export function lessonAt(set: LessonSet, day: Date, slot: number): Lesson | undefined {
  return (
    set.overrides.get(`${ymd(day)}#${slot}`) ??
    set.weekly.find((l) => l.weekday === isoWeekday(day) && l.slot === slot)
  );
}

export function lessonsOfDay(set: LessonSet, day: Date, slots: number) {
  const out: { slot: number; lesson: Lesson }[] = [];
  for (let s = 1; s <= slots; s++) {
    const lesson = lessonAt(set, day, s);
    if (lesson) out.push({ slot: s, lesson });
  }
  return out;
}

/** Jadvalda ko'rsatiladigan paralar soni (kamida MIN_SLOTS, kerak bo'lsa ko'proq). */
export function slotCount(set: LessonSet) {
  const max = Math.max(0, ...set.weekly.map((l) => l.slot), ...[...set.overrides.values()].map((l) => l.slot));
  return Math.min(SLOTS.length, Math.max(MIN_SLOTS, max));
}
