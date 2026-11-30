import "server-only";
import { z } from "zod";
import { aiComplete } from "@/lib/ai";
import { buildGroundedSource, foreignCitations, GROUNDING_RULES } from "@/lib/legal/grounding";

/** «Voqeali misol»: modda mazmunini kazus (voqea) orqali sahnama-sahna tushuntirish. */
export const scenarioSchema = z.object({
  title: z.string().min(1),
  scenes: z
    .array(
      z.object({
        heading: z.string().min(1), // «Voqea», «Muammo», «Modda qo'llanishi», «Xulosa»
        text: z.string().min(1),
      }),
    )
    .min(3)
    .max(8),
  keyPoints: z.array(z.string().min(1)).min(1).max(6),
});
export type ScenarioData = z.infer<typeof scenarioSchema>;

type Article = { number: string; title: string; text: string; documentId: string; documentTitle: string };

const SYSTEM = `Siz bojxona huquqi bo'yicha o'qituvchisiz. Foydalanuvchi bergan modda matni asosida kursantlarga mo'ljallangan qisqa "voqeali misol" (kazus) tuzing.
Qoidalar:
- Faqat berilgan modda matniga tayaning; matnda yo'q qoida, muddat yoki jarima summasini o'ylab topmang.
- Aniq va sodda o'zbek tilida (lotin yozuvi) yozing. Shaxslarni faqat rol bilan atang (importyor, bojxona inspektori), haqiqiy ism ishlatmang.
- 4-6 ta sahna: voqea bayoni, muammo, modda qanday qo'llanishi, xulosa.
- Faqat JSON qaytaring, boshqa matn yo'q: {"title": string, "scenes": [{"heading": string, "text": string}], "keyPoints": string[]}`;

function extractJson(raw: string) {
  const s = raw.replace(/^```(?:json)?\s*/i, "").replace(/```\s*$/, "").trim();
  const a = s.indexOf("{");
  const b = s.lastIndexOf("}");
  return JSON.parse(a >= 0 && b > a ? s.slice(a, b + 1) : s);
}

/** Demo rejim: API kaliti yo'q yoki so'rov xato bo'lsa — hech narsa qo'shmasdan, faqat modda matnining o'zi qismlarga bo'linadi. */
function demoScenario(a: Article): ScenarioData {
  const parts = a.text.split(/\n+/).map((p) => p.trim()).filter(Boolean);
  const scenes = parts.slice(0, 8).map((text, i) => ({ heading: `${i + 1}-qism`, text }));
  while (scenes.length < 3) scenes.push({ heading: "Modda matni", text: `${a.number}-modda. ${a.title}` });
  return {
    title: `${a.number}-modda: ${a.title}`,
    scenes,
    keyPoints: [`${a.number}-modda matnini to'liq o'qib chiqing`],
  };
}

export async function generateScenario(a: Article): Promise<{ data: ScenarioData; model: string }> {
  const model = process.env.AI_MODEL || "claude-sonnet-5-5";
  const demoAllowed = process.env.DEMO_FALLBACK === "true";

  try {
    const source = await buildGroundedSource(a);
    let data: ScenarioData | null = null;
    for (let attempt = 0; attempt < 2 && !data; attempt++) {
      const text = await aiComplete({ system: SYSTEM + GROUNDING_RULES, user: source.prompt, maxTokens: 2000, timeoutMs: 45_000 });
      const parsed = scenarioSchema.parse(extractJson(text));
      const foreign = foreignCitations([parsed.title, ...parsed.keyPoints, ...parsed.scenes.map((s) => s.text)], source.allowed);
      if (foreign.length === 0) data = parsed;
    }
    if (!data) throw new Error("Voqea manbada yo'q moddalarga tayangan");
    return { data, model: process.env.ANTHROPIC_API_KEY ? model : "openai" };
  } catch (e) {
    if (demoAllowed) return { data: demoScenario(a), model: "demo-fallback" };
    throw e;
  }
}
