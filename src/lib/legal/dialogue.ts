import "server-only";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { db } from "@/lib/db";
import { aiComplete } from "@/lib/ai";
import { LOCATIONS } from "@/lib/legal/locations";
import { buildGroundedSource, foreignCitations, GROUNDING_RULES } from "@/lib/legal/grounding";

/**
 * Modda → personajlar dialogi (kazus) → ElevenLabs ovozi → ArticleVideo(AI_GENERATED).
 * Ovoz fayllari public/audio/<articleId>/ ga yoziladi (mahalliy yoki o'z serveringizda).
 */

export const CHARACTER_KINDS = ["NARRATOR", "OFFICER", "PARTICIPANT", "OTHER"] as const;

export const dialogueSchema = z.object({
  title: z.string().min(1),
  characters: z
    .array(
      z.object({
        id: z.string().min(1),
        name: z.string().min(1), // «Inspektor Karimov»
        label: z.string().min(1), // «Bojxona inspektori», «Importyor», «Broker»
        kind: z.enum(CHARACTER_KINDS),
        gender: z.enum(["M", "F"]).catch("M"),
      }),
    )
    .min(2)
    .max(5),
  scenes: z
    .array(
      z.object({
        heading: z.string().min(1),
        location: z.enum(LOCATIONS).catch("CUSTOMS_OFFICE"), // sahna qayerda bo'ladi
        lines: z
          .array(z.object({
            speaker: z.string().min(1),
            text: z.string().min(1).max(450), // ekranda ko'rinadigan matn
            speech: z.string().max(700).optional(), // ovozlash uchun matn: raqam va qisqartmalar so'z bilan
            emotion: z.enum(["neutral", "serious", "friendly", "surprised", "concerned", "explaining"]).catch("neutral"),
            key: z.boolean().catch(false), // o'rganilishi shart bo'lgan qoida/ta'rif/muddat qatori
            focus: z.string().optional(), // text ichidagi eng muhim ibora (ekranda ajratib ko'rsatiladi)
            source: z.string().max(80).optional(), // «22-modda, 2-qism»: ovozga kirmaydi, ekranda ko'rsatiladi
            audio: z.string().optional(),
          }))
          .min(1)
          .max(8),
      }),
    )
    .min(3)
    .max(6),
  keyPoints: z.array(z.string().min(1)).min(1).max(6),
  notes: z.array(z.string().min(1)).max(6).optional(), // o'qituvchi uchun: noaniq/talqin talab qiladigan joylar
});
export type Dialogue = z.infer<typeof dialogueSchema>;

type Article = { id: string; number: string; title: string; text: string; documentId: string; documentTitle: string };

const SYSTEM = `Siz bojxona huquqi o'qituvchisiz. Berilgan modda matni asosida kursantlarga mo'ljallangan qisqa o'quv videosi ssenariysini yozing: personajlar dialogi shaklidagi kazus.
Qoidalar:
- Faqat berilgan modda matniga tayaning. Matnda yo'q muddat, jarima yoki talabni o'ylab topmang.
- Personajlar: tushuntiruvchi ovoz (kind NARRATOR), bojxona xodim(lar)i (OFFICER), tashqi iqtisodiy faoliyat (TIF) ishtirokchisi: importyor, eksportyor yoki broker (PARTICIPANT), kerak bo'lsa boshqa shaxs (OTHER). Jami 3-4 personaj, bittasi NARRATOR bo'lsin.
- 4-5 sahna: voqea boshlanishi, muammo, moddaning qo'llanishi (aynan qaysi talab va nima uchun), yechim, xulosa.
- Har sahna haqiqiy joyda bo'ladi, shuning uchun har sahnaga "location" bering: BORDER (chegara o'tkazish punkti), AIRPORT (aeroport), SEAPORT (dengiz porti), RAILWAY (temir yo'l stansiyasi), CUSTOMS_OFFICE (bojxona idorasi), WAREHOUSE (bojxona ombori), ROAD (avtomobil yo'li posti). Voqea mazmuniga mos joyni tanlang va sahnalar bir xil joyda takrorlanmasin.
- Har sahnada 2-3 personaj gaplashsin, NARRATOR esa faqat sahnani qisqa tushuntirsin. Personajlar harakatda, jonli gaplashsin (savol-javob, e'tiroz, tushuntirish).
- Har personajga "gender" bering: "M" yoki "F".
- Har bir qator 1-3 qisqa jumla (450 belgidan oshmasin), og'zaki so'zlashuv uslubida, sodda o'zbek tilida (lotin yozuvi). Raqam va qisqartmalarni so'z bilan o'qilishi oson shaklda yozing.
- Ism sifatida o'ylab topilgan, tasodifiy ismlar ishlating; haqiqiy shaxs va kompaniyalarni ishlatmang.
- O'RGANISH UCHUN URG'U: har sahnada modda mazmunidagi eng muhim 1-2 ta qoida, ta'rif, muddat yoki talab aniq aytilsin. Bunday qatorga "key": true bering va "focus" ga shu qatordagi eng muhim 2-6 so'zli iborani (text ichidan aynan nusxa) yozing. Key qator modda matniga yaqin, aniq va to'liq bo'lsin, boshqa qatorlar qisqa va jonli.
- Har sahna oxirida NARRATOR "Esda tuting: ..." deb sahnadagi asosiy qoidani bir jumlada takrorlasin ("key": true).
- "emotion" bering: neutral, serious (qoida, talab, javobgarlik), friendly (salomlashish, yordam), surprised, concerned (muammo, buzilish), explaining (tushuntirish).
- "speech": ovozlash uchun o'qilish shakli. Unda barcha raqamlar, modda raqamlari, sanalar va qisqartmalar (TIF, XYT, kg, %) adabiy talaffuzda to'liq so'z bilan yozilsin: "18-modda" -> "o'n sakkizinchi modda", "TIF" -> "tashqi iqtisodiy faoliyat". O'zbek adabiy tilida, imlo xatosiz yozing. "text" esa ekranda ko'rinadigan oddiy matn.
ANIQLIK (eng muhim qoida):
- Faqat berilgan modda matnidagi ma'lumotdan foydalaning. Modda raqami, jarima miqdori, muddat yoki tartibni o'zingizdan O'YLAB TOPMANG. "mumkin" va "shart" kabi so'zlar ma'nosini o'zgartirmang.
- Moddadagi barcha muhim qismni qamrab oling (kimga taalluqli, huquq, majburiyat, taqiq, javobgarlik, muddat, istisno), birortasini tashlab ketmang.
- Har "key" qatorga "source" bering: tayangan modda va qism/band ("22-modda, 2-qism"). U ovozga kirmaydi.
- Modda matnida noaniq yoki talqin talab qiladigan joy bo'lsa, uni "notes" ro'yxatiga yozing (o'qituvchi uchun), videoda taxmin qilmang. Yo'q bo'lsa, "notes": [].

VIDEO TUZILMASI:
1. Birinchi sahna hayotiy savol yoki vaziyat bilan boshlansin (kirish ilmog'i), shundan keyin muammo.
2. Asosiy qism: moddaning har muhim qismi hayotiy misolda tushuntirilsin.
3. Agar modda matnida bor bo'lsa: "nima mumkin emas" va "buzsangiz nima bo'ladi".
4. Oxirgi sahnada 3 ta asosiy xulosa ("keyPoints" ham aynan 3 ta) va yakuniy NARRATOR qatori: modda matnidan tashqari xulosa o'ylab topmay, "Bu video o'quv maqsadida tayyorlangan. Aniq holat uchun qonun matniga va o'qituvchingizga murojaat qiling." degan ma'noda ogohlantirish.
5. Personajlar butun video davomida bir xil bo'lsin.

OVOZ UCHUN YOZISH (speech):
- Gaplar qisqa: 8-15 so'z. Ohang: tinch, ishonchli, do'stona, ustoz kabi; qo'rqituvchi yoki quruq rasmiy emas.
- Harflar: oʻ, gʻ, sh, ch, ng; tutuq belgisi uchun "ʼ" (maʼlumot, taʼlim, maʼmuriy).
- Raqam, sana, modda raqami, foiz va qisqartmalar so'z bilan: "2016-yil" -> "ikki ming o'n oltinchi yil", "22-modda" -> "yigirma ikkinchi modda", "%" -> "foiz", "O'zR" -> "O'zbekiston Respublikasi". Qavs, slesh, nuqtali vergul va belgilar ishlatmang.
- Rus va ingliz so'zlaridan qoching; qochib bo'lmasa o'zbekcha o'qilishi bilan yozing.
- Faqat JSON qaytaring, boshqa matn yo'q:
{"title": string, "characters": [{"id": string, "name": string, "label": string, "kind": "NARRATOR"|"OFFICER"|"PARTICIPANT"|"OTHER", "gender": "M"|"F"}], "scenes": [{"heading": string, "location": "BORDER"|"AIRPORT"|"SEAPORT"|"RAILWAY"|"CUSTOMS_OFFICE"|"WAREHOUSE"|"ROAD", "lines": [{"speaker": <character id>, "text": string, "speech": string, "emotion": string, "key": boolean, "focus": string, "source": string}]}], "keyPoints": string[], "notes": string[]}`;

function extractJson(raw: string) {
  const s = raw.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
  const a = s.indexOf("{");
  const b = s.lastIndexOf("}");
  return JSON.parse(a >= 0 && b > a ? s.slice(a, b + 1) : s);
}

async function writeDialogue(a: Article): Promise<Dialogue> {
  const source = await buildGroundedSource(a);
  let lastError: unknown;
  // Manbadan tashqari modda tilga olinsa — bir marta qayta yozdiramiz, keyin rad etamiz
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const text = await aiComplete({ system: SYSTEM + GROUNDING_RULES, user: source.prompt, maxTokens: 6000 });
      const data = dialogueSchema.parse(extractJson(text));
      // Qator personaj id'si ro'yxatda bo'lishi shart
      const ids = new Set(data.characters.map((c) => c.id));
      for (const s of data.scenes) for (const l of s.lines) if (!ids.has(l.speaker)) throw new Error(`Noma'lum personaj: ${l.speaker}`);
      const foreign = foreignCitations(
        [data.title, ...data.keyPoints, ...data.scenes.flatMap((s) => s.lines.flatMap((l) => [l.text, l.source]))],
        source.allowed,
      );
      if (foreign.length) throw new Error(`Ssenariy manbada yo'q moddalarga tayangan: ${foreign.join(", ")}`);
      return data;
    } catch (e) {
      lastError = e;
    }
  }
  throw lastError;
}

// ElevenLabs'ning tayyor (premade) ovozlari; .env orqali almashtiriladi
const DEFAULT_VOICES: Record<(typeof CHARACTER_KINDS)[number], string> = {
  NARRATOR: "pNInz6obpgDQGcFmaJgB",
  OFFICER: "TxGEqnHWrfWFTfGW9XjX",
  PARTICIPANT: "ErXwobaYiN019PkySvjV",
  OTHER: "EXAVITQu4vr4xnSDxMaL",
};

function voiceFor(kind: (typeof CHARACTER_KINDS)[number], index: number) {
  return process.env[`ELEVENLABS_VOICE_${kind}`] || DEFAULT_VOICES[kind] || DEFAULT_VOICES.OTHER || String(index);
}

const EMOTION_TAG: Record<string, string> = {
  serious: "[serious] ",
  friendly: "[warmly] ",
  surprised: "[surprised] ",
  concerned: "[concerned] ",
  explaining: "[calmly] ",
};

/** ElevenLabs v3 audio teglari (modelga mos bo'lsa); key qatorlarda pauza bilan urg'u beriladi. */
function speechText(line: { text: string; speech?: string; emotion?: string; key?: boolean }) {
  const model = process.env.ELEVENLABS_MODEL || "eleven_v3";
  const base = (line.speech || line.text).trim();
  if (!model.includes("v3")) return line.key ? `<break time="0.6s" /> ${base}` : base;
  const tag = line.key ? "[serious] " : (EMOTION_TAG[line.emotion ?? "neutral"] ?? "");
  return line.key ? `${tag}... ${base}` : `${tag}${base}`;
}

async function speak(text: string, voiceId: string): Promise<Buffer> {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) throw new Error("ELEVENLABS_API_KEY .env faylida yo'q");
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${voiceId}?output_format=mp3_44100_96`;
  const call = (extra: Record<string, unknown>) =>
    fetch(url, {
      method: "POST",
      headers: { "xi-api-key": key, "content-type": "application/json" },
      body: JSON.stringify({
        text,
        model_id: process.env.ELEVENLABS_MODEL || "eleven_v3",
        voice_settings: { stability: 0.5 },
        ...extra,
      }),
      signal: AbortSignal.timeout(60_000),
    });
  // Tilni majburlash (o'zbekcha talaffuz uchun); model qo'llamasa, tilsiz qayta urinadi
  let res = await call({ language_code: process.env.ELEVENLABS_LANGUAGE || "uz" });
  if (res.status === 400 || res.status === 422) res = await call({});
  if (!res.ok) throw new Error(`ElevenLabs xatosi: ${res.status} ${(await res.text()).slice(0, 200)}`);
  return Buffer.from(await res.arrayBuffer());
}

export function audioDir(articleId: string) {
  return path.join(process.cwd(), "public", "audio", articleId);
}

/** Moddaning o'quv videosini yaratadi. Mavjud AI videosi bo'lsa, almashtiradi. */
export async function createArticleVideo(articleId: string, createdById: string) {
  const article = await db.legalArticle.findUnique({
    where: { id: articleId },
    include: { document: { select: { title: true } } },
  });
  if (!article) throw new Error("Modda topilmadi");
  if (article.isPlaceholder) throw new Error("Moddaning rasmiy matni yuklanmagan");

  const dialogue = await writeDialogue({
    id: article.id,
    documentId: article.documentId,
    number: article.number,
    title: article.title,
    text: article.text,
    documentTitle: article.document.title,
  });

  const kindOf = new Map(dialogue.characters.map((c, i) => [c.id, { kind: c.kind, i }]));
  const dir = audioDir(article.id);
  await rm(dir, { recursive: true, force: true });
  await mkdir(dir, { recursive: true });

  let n = 0;
  for (const scene of dialogue.scenes) {
    for (const line of scene.lines) {
      n += 1;
      const c = kindOf.get(line.speaker)!;
      const mp3 = await speak(speechText(line), voiceFor(c.kind, c.i));
      const file = `${String(n).padStart(2, "0")}.mp3`;
      await writeFile(path.join(dir, file), mp3);
      line.audio = `/audio/${article.id}/${file}`;
    }
  }

  await db.articleVideo.deleteMany({ where: { articleId: article.id, kind: "AI_GENERATED" } });
  return db.articleVideo.create({
    data: { articleId: article.id, kind: "AI_GENERATED", script: dialogue, status: "APPROVED", createdById },
  });
}

export async function deleteArticleVideo(videoId: string) {
  const v = await db.articleVideo.findUnique({ where: { id: videoId } });
  if (!v) return;
  await db.articleVideo.delete({ where: { id: videoId } });
  if (v.kind === "AI_GENERATED") await rm(audioDir(v.articleId), { recursive: true, force: true });
}
