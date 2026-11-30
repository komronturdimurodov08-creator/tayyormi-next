/**
 * Matnni bo'laklarga (chunk) bo'lish.
 *
 * Qoida sodda va bashorat qilinadigan: avval xatboshilar bo'yicha, har bo'lak ~1200 belgigacha.
 * Juda uzun xatboshi gaplarga bo'linadi. Bo'laklar orasida takror (overlap) yo'q —
 * shunda «Material, N-bo'lak» manbasi aniq bitta joyni ko'rsatadi.
 */

export const TARGET_CHUNK = 1200;
const HARD_MAX = 1800;
const MIN_CHUNK = 200;

/** PDF'dan keladigan ortiqcha bo'shliqlar, sahifa raqamlari va tire bilan bo'lingan so'zlarni tozalash. */
export function cleanText(raw: string) {
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(/­/g, "") // yumshoq tire
    .replace(/(\w)-\n(\w)/g, "$1$2") // satr oxirida bo'lingan so'z
    .replace(/^\s*-- \d+ of \d+ --\s*$/gm, "") // pdf-parse sahifa ajratgichi
    .replace(/^\s*\d{1,4}\s*$/gm, "") // yolg'iz sahifa raqami
    .replace(/[ \t\f\v]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function splitLong(paragraph: string): string[] {
  if (paragraph.length <= HARD_MAX) return [paragraph];
  const sentences = paragraph.match(/[^.!?;]+[.!?;]+["»)]?\s*|[^.!?;]+$/g) ?? [paragraph];
  const out: string[] = [];
  let buf = "";
  for (const s of sentences) {
    if (buf && buf.length + s.length > TARGET_CHUNK) {
      out.push(buf.trim());
      buf = "";
    }
    // Gapning o'zi juda uzun bo'lsa — qattiq kesamiz
    if (s.length > HARD_MAX) {
      for (let i = 0; i < s.length; i += TARGET_CHUNK) out.push(s.slice(i, i + TARGET_CHUNK).trim());
      continue;
    }
    buf += s;
  }
  if (buf.trim()) out.push(buf.trim());
  return out;
}

export function chunkText(raw: string): string[] {
  const text = cleanText(raw);
  if (!text) return [];

  // Bitta \n bilan ajratilgan satrlarni xatboshi ichida birlashtiramiz
  const paragraphs = text
    .split(/\n{2,}/)
    .map((p) => p.replace(/\n/g, " ").trim())
    .filter(Boolean)
    .flatMap(splitLong);

  const chunks: string[] = [];
  let buf = "";
  for (const p of paragraphs) {
    if (buf && buf.length + p.length + 2 > TARGET_CHUNK) {
      chunks.push(buf);
      buf = "";
    }
    buf = buf ? `${buf}\n\n${p}` : p;
  }
  if (buf) {
    // Oxirgi juda kichik bo'lak oldingisiga qo'shiladi
    if (buf.length < MIN_CHUNK && chunks.length) chunks[chunks.length - 1] += `\n\n${buf}`;
    else chunks.push(buf);
  }
  return chunks;
}
