import { z } from "zod";
import type { PrismaClient } from "@prisma/client";

/**
 * Normativ hujjat JSON'ini bazaga import qilish.
 * Seed ham, o'qituvchi panelidagi «JSON import» tugmasi ham shu funksiyadan foydalanadi.
 *
 * Format (data/bojxona-kodeksi.json):
 * { "hujjat": "...", "manba_url": "...", "moddalar": [{ "raqam", "sarlavha", "matn", "mavzu", "sahifa" }] }
 */

export const legalJsonSchema = z.object({
  hujjat: z.string().trim().min(1),
  manba_url: z.string().trim().optional().default(""),
  moddalar: z
    .array(
      z.object({
        raqam: z.coerce.string().trim().min(1),
        sarlavha: z.string().trim().default(""),
        matn: z.string().trim().min(1),
        mavzu: z.string().trim().optional(),
        sahifa: z.coerce.number().int().positive().optional(), // PDF'dagi sahifa
      }),
    )
    .default([]),
});

export type LegalJson = z.infer<typeof legalJsonSchema>;

/** Matnni solishtirish uchun normallashtirish: kichik harf, apostrof turlarini birlashtirish. */
export function normalize(s: string) {
  return s
    .toLowerCase()
    .replace(/[ʻʼ‘’`´]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

/** «12-1» -> 12001, «150» -> 150000: ro'yxatda tabiiy tartib uchun. */
export function articleSortKey(raqam: string) {
  const [main, sub] = raqam.split(/[-.]/);
  return (parseInt(main, 10) || 0) * 1000 + (parseInt(sub ?? "0", 10) || 0);
}

export const PLACEHOLDER_TEXT = "[lex.uz'dan rasmiy matnni qo'ying]";

/**
 * Hujjat va moddalarni upsert qiladi. Mavjud modda (hujjat + raqam) yangilanadi.
 * «mavzu» maydoni fandagi mavzu nomiga mos kelsa, modda o'sha mavzuga bog'lanadi.
 */
export async function importLegalDocument(
  db: PrismaClient,
  structureId: string,
  input: unknown,
  opts: { placeholderIfEmpty?: boolean } = {},
) {
  const data = legalJsonSchema.parse(input);

  const doc = await db.legalDocument.upsert({
    where: { structureId_title: { structureId, title: data.hujjat } },
    update: { sourceUrl: data.manba_url || null },
    create: { structureId, title: data.hujjat, sourceUrl: data.manba_url || null },
  });

  let moddalar = data.moddalar;
  let isPlaceholder = false;
  if (moddalar.length === 0 && opts.placeholderIfEmpty) {
    // Fayl bo'sh — matnni o'ylab topmaymiz, faqat belgili namuna qo'yamiz
    isPlaceholder = true;
    moddalar = [
      { raqam: "1", sarlavha: PLACEHOLDER_TEXT, matn: PLACEHOLDER_TEXT, mavzu: undefined, sahifa: undefined },
      { raqam: "2", sarlavha: PLACEHOLDER_TEXT, matn: PLACEHOLDER_TEXT, mavzu: undefined, sahifa: undefined },
    ];
  }

  // Shu tuzilmadagi mavzular: nomi bo'yicha bog'lash uchun
  const topics = await db.topic.findMany({
    where: { subject: { structureId } },
    select: { id: true, title: true },
  });
  const topicByName = new Map(topics.map((t) => [normalize(t.title), t.id]));

  const existingRows = await db.legalArticle.findMany({
    where: { documentId: doc.id },
    select: { id: true, number: true, isPlaceholder: true },
  });

  // Namuna faqat hujjatda haqiqiy modda bo'lmasa qo'yiladi (seed qayta ishlaganda haqiqiy matn ustiga yozilmasin)
  if (isPlaceholder && existingRows.some((r) => !r.isPlaceholder)) {
    return { documentId: doc.id, created: 0, updated: 0, placeholder: false };
  }

  // Bir raqam ikki marta kelsa — oxirgisi olinadi
  const unique = new Map(moddalar.map((m) => [m.raqam, m]));
  const existingByNumber = new Map(existingRows.map((r) => [r.number, r.id]));

  const toCreate = [];
  const toUpdate = [];
  for (const m of unique.values()) {
    const fields = {
      title: m.sarlavha,
      text: m.matn,
      sortKey: articleSortKey(m.raqam),
      topicHint: m.mavzu ?? null,
      topicId: m.mavzu ? (topicByName.get(normalize(m.mavzu)) ?? null) : null,
      isPlaceholder,
      pdfPage: m.sahifa ?? null,
    };
    const id = existingByNumber.get(m.raqam);
    if (id) toUpdate.push(db.legalArticle.update({ where: { id }, data: fields }));
    else toCreate.push({ documentId: doc.id, number: m.raqam, ...fields });
  }

  // Ommaviy yozish: yuzlab moddalar ham bir necha so'rovda saqlanadi
  if (toCreate.length) await db.legalArticle.createMany({ data: toCreate });
  for (let i = 0; i < toUpdate.length; i += 50) await db.$transaction(toUpdate.slice(i, i + 50));
  const created = toCreate.length;
  const updated = toUpdate.length;

  // Haqiqiy moddalar kelganda eski namunalarni olib tashlaymiz
  if (!isPlaceholder && moddalar.length > 0) {
    await db.legalArticle.deleteMany({ where: { documentId: doc.id, isPlaceholder: true } });
  }

  return { documentId: doc.id, created, updated, placeholder: isPlaceholder };
}
