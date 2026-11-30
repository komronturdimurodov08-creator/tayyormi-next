/** Dars jadvali: server va mijoz uchun umumiy konstantalar. */

export const SLOTS = [
  { n: 1, start: "08:30" },
  { n: 2, start: "10:10" },
  { n: 3, start: "12:00" },
  { n: 4, start: "14:00" },
  { n: 5, start: "15:40" },
] as const;
export const LESSON_MINUTES = 80;

export const toMin = (hhmm: string) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3));

export function slotEnd(start: string) {
  const m = toMin(start) + LESSON_MINUTES;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

export const LESSON_KINDS = ["LECTURE", "PRACTICE", "SEMINAR", "OTHER"] as const;
export type LessonKindKey = (typeof LESSON_KINDS)[number];

/** Dars turi ranglari va nomi (prototip: ma'ruza — ko'k, amaliy — oltin, seminar — firuza). */
export const KIND_STYLE: Record<LessonKindKey, { box: string; label: string }> = {
  LECTURE: { box: "bg-[#eef2fa] border-[#d7e0f2]", label: "Ma'ruza" },
  PRACTICE: { box: "bg-[#fdf3e1] border-[#f1dcb1]", label: "Amaliy" },
  SEMINAR: { box: "bg-[#e3f3f3] border-[#c5e5e5]", label: "Seminar" },
  OTHER: { box: "bg-[#f5f6f9] border-[#e3e7ef]", label: "Boshqa" },
};

/** 6 kunlik o'quv haftasi: 1 = dushanba ... 6 = shanba */
export const WEEKDAYS = [
  { n: 1, label: "Dushanba" },
  { n: 2, label: "Seshanba" },
  { n: 3, label: "Chorshanba" },
  { n: 4, label: "Payshanba" },
  { n: 5, label: "Juma" },
  { n: 6, label: "Shanba" },
] as const;
