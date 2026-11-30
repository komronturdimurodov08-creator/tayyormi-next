/**
 * Guruh nomi qoidasi: «<harflar>-<guruh raqami><qabul yili (2 raqam)>».
 * Masalan BI-225: BI yo'nalishi, 2-guruh, 2025-yilda o'qishga kirgan.
 * Kurs va semestr shu qabul yilidan hisoblanadi (o'quv yili sentyabrda boshlanadi).
 */

export const GROUP_NAME_RE = /^[A-Za-zА-Яа-яЁёʻʼ']{1,6}-\d{3,4}$/;

/** Nomdagi oxirgi 2 raqam — qabul yili (to'liq yil). Qoida bo'yicha bo'lmasa — null. */
export function intakeYear(name: string): number | null {
  const m = name.trim().match(/-\d*?(\d{2})$/);
  return m ? 2000 + Number(m[1]) : null;
}

/** Joriy kurs va semestr. O'quv yili: sentyabr–yanvar — toq semestr, fevral–avgust — juft semestr. */
export function courseOf(name: string, now = new Date()): { year: number; course: number; semester: number } | null {
  const year = intakeYear(name);
  if (!year) return null;
  const month = now.getMonth(); // 0 = yanvar
  // O'quv yilining boshlanish yili: sentyabrdan keyin — shu yil, aks holda — o'tgan yil
  const academicStart = month >= 8 ? now.getFullYear() : now.getFullYear() - 1;
  const course = academicStart - year + 1;
  if (course < 1 || course > 6) return null;
  const firstHalf = month >= 8 || month === 0; // sentyabr–yanvar
  return { year, course, semester: course * 2 - (firstHalf ? 1 : 0) };
}

/** Yangi guruh nomini tekshiradi. Xato bo'lsa — xabar (o'zbekcha kalit), bo'lmasa — null. */
export function validateGroupName(name: string, now = new Date()): string | null {
  if (!GROUP_NAME_RE.test(name.trim())) return "Guruh nomi qoidasi: harflar, chiziqcha, guruh raqami va qabul yilining oxirgi 2 raqami (masalan: BI-225)";
  const year = intakeYear(name)!;
  if (year > now.getFullYear() || year < now.getFullYear() - 6) return "Nom oxiridagi 2 raqam qabul yili bo'lishi kerak (masalan: 25 — 2025-yil)";
  return null;
}
