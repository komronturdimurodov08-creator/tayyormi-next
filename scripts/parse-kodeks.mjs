// Ishlatish: node scripts/parse-kodeks.mjs [kirish.txt] [chiqish.json]
// lex.uz'dan nusxalangan matnni data/bojxona-kodeksi.json formatiga o'giradi (matn o'zgartirilmaydi).
import { readFileSync, writeFileSync } from "node:fs";

const input = process.argv[2] ?? "data/kodeks-raw.txt";
const output = process.argv[3] ?? "data/bojxona-kodeksi.json";

const lines = readFileSync(input, "utf8").replace(/\r/g, "").split("\n");

const HEAD = /^(\d+)-modda\.\s+(.+)$/;
const SECTION = /^(\d+-bob\.|[IVX]+\s+bo[ʻʼ'‘’`]?lim\.)/i;

const articles = [];
let cur = null;
let lastMain = 0;

for (const raw of lines) {
  const line = raw.trim();
  if (!line) continue;
  const h = line.match(HEAD);
  if (h) {
    let num = parseInt(h[1], 10);
    let raqam = String(num);
    // «71-modda» (7-1): oldingi modda raqamiga bitta raqam qo'shilgan bo'lsa — qo'shimcha modda
    const prev = String(lastMain);
    if (lastMain > 0 && num > lastMain + 1 && raqam.startsWith(prev) && raqam.length === prev.length + 1) {
      raqam = `${prev}-${raqam.slice(prev.length)}`;
    } else {
      lastMain = num;
    }
    cur = { raqam, sarlavha: h[2].trim(), matn: [] };
    articles.push(cur);
    continue;
  }
  if (!cur) continue; // birinchi moddagacha bo'lgan sarlavhalar
  if (SECTION.test(line)) continue; // bob/bo'lim nomlari modda matni emas
  cur.matn.push(line);
}

const moddalar = articles
  .filter((a) => a.matn.length > 0)
  .map((a) => ({ raqam: a.raqam, sarlavha: a.sarlavha, matn: a.matn.join("\n") }));

writeFileSync(
  output,
  JSON.stringify(
    { hujjat: "O'zbekiston Respublikasining Bojxona kodeksi", manba_url: "https://lex.uz/", moddalar },
    null,
    2,
  ) + "\n",
  "utf8",
);
console.log(`${moddalar.length} ta modda yozildi: ${moddalar.map((m) => m.raqam).join(", ")}`);
