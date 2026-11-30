import "server-only";
import { db } from "@/lib/db";

/**
 * Video va voqeali misollar uchun yagona manba: faqat shu hujjat (Bojxona kodeksi) matni.
 * Modda boshqa moddaga havola qilsa («ushbu Kodeksning 218-moddasida»), o'sha modda matni ham
 * shu hujjatning o'zidan olinadi — AI uni o'zi «eslab» to'ldirmasligi uchun.
 */

const SUP_DIGITS: Record<string, string> = { "⁰": "0", "¹": "1", "²": "2", "³": "3", "⁴": "4", "⁵": "5", "⁶": "6", "⁷": "7", "⁸": "8", "⁹": "9" };

/** «300¹-moddasida» -> «300-1»; «218-moddasida» -> «218». Bazadagi raqam formatiga mos. */
export function articleRefs(text: string): string[] {
  const out = new Set<string>();
  for (const m of text.matchAll(/(\d{1,3})([⁰¹²³⁴⁵⁶⁷⁸⁹]?)\s*-\s*modda/g)) {
    out.add(m[2] ? `${m[1]}-${SUP_DIGITS[m[2]]}` : m[1]);
  }
  return [...out];
}

/** Ssenariydagi «source»/matnda tilga olingan modda raqamlari: «22-modda, 2-qism», «7-1-modda», «7¹-modda». */
function citedNumbers(text: string): string[] {
  const out = new Set<string>();
  // «7-1-modda» shaklini avval olamiz, aks holda undan «1-modda» ham ajralib qoladi
  const rest = text.replace(/(\d{1,3})-(\d)-modda/g, (_, a: string, b: string) => {
    out.add(`${a}-${b}`);
    return " ";
  });
  for (const n of articleRefs(rest)) out.add(n);
  return [...out];
}

export type GroundedSource = {
  /** AI'ga yuboriladigan to'liq manba matni */
  prompt: string;
  /** Ssenariyda tilga olinishi mumkin bo'lgan modda raqamlari (asosiy + havola qilinganlar) */
  allowed: Set<string>;
};

type Article = { number: string; title: string; text: string; documentId: string; documentTitle: string };

const MAX_REFS = 6;
const MAX_REF_CHARS = 2500;

export async function buildGroundedSource(a: Article): Promise<GroundedSource> {
  const refNumbers = articleRefs(a.text).filter((n) => n !== a.number);
  const refs = refNumbers.length
    ? await db.legalArticle.findMany({
        where: { documentId: a.documentId, number: { in: refNumbers.slice(0, MAX_REFS) }, isPlaceholder: false },
        select: { number: true, title: true, text: true },
        orderBy: { sortKey: "asc" },
      })
    : [];

  // Asosiy modda matnida tilga olingan raqamlar ham manbaning o'zida bor — ularni aytish mumkin
  const allowed = new Set([a.number, ...refNumbers]);

  let prompt = `MANBA: ${a.documentTitle} (rasmiy matn). Boshqa manba yo'q.

=== ASOSIY MODDA ===
${a.number}-modda. ${a.title}

${a.text}`;

  if (refs.length) {
    prompt += `

=== ASOSIY MODDADA HAVOLA QILINGAN MODDALAR (faqat ma'lumot uchun, xuddi shu Kodeksdan) ===`;
    for (const r of refs) {
      const text = r.text.length > MAX_REF_CHARS ? r.text.slice(0, MAX_REF_CHARS).trimEnd() + " […]" : r.text;
      prompt += `\n\n${r.number}-modda. ${r.title}\n${text}`;
    }
  }
  return { prompt, allowed };
}

/** Bir nechta matn bo'lagidan manbada yo'q modda raqamlarini topadi (bo'sh ro'yxat — hammasi joyida). */
export function foreignCitations(texts: (string | undefined)[], allowed: Set<string>): string[] {
  const bad = new Set<string>();
  for (const t of texts) {
    if (!t) continue;
    for (const n of citedNumbers(t)) if (!allowed.has(n)) bad.add(n);
  }
  return [...bad];
}

/** Barcha generatorlar uchun umumiy qat'iy qoida (system prompt oxiriga qo'shiladi). */
export const GROUNDING_RULES = `
MANBA CHEKLOVI (buzilmasligi shart):
- Yagona manba — foydalanuvchi xabaridagi «MANBA» bloki: O'zbekiston Respublikasining Bojxona kodeksi matni. Boshqa qonun, Vazirlar Mahkamasi qarori, internet yoki o'z bilimingizdan biror qoida, raqam, muddat, summa, stavka yoki tartib QO'SHMANG.
- Faqat «ASOSIY MODDA» va unda havola qilingan, MANBA blokida berilgan moddalarga tayaning. Boshqa modda raqamlarini tilga olmang.
- Agar biror savolga javob manbada bo'lmasa, uni o'ylab topmang: "bu masala ushbu moddada belgilanmagan" deb ayting yoki umuman kiritmang.
- Voqea (personajlar, joy, tovar turi) faqat modda qoidasini tushuntirish uchun shartli misol; unga qonunda yo'q huquqiy natija bog'lamang.`;
