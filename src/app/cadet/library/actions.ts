"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { getT } from "@/i18n/server";
import { generateScenario } from "@/lib/legal/scenario";

export type ScenarioState = { error?: string; ok?: boolean };

/** Modda uchun voqeali misolni yaratadi va keshlaydi (bitta modda — bitta voqea). */
export async function generateScenarioAction(articleId: string): Promise<ScenarioState> {
  const user = await requireRole("CADET");
  const t = await getT();
  const article = await db.legalArticle.findFirst({
    where: { id: articleId, document: { structureId: user.structureId } },
    include: { document: { select: { title: true } }, scenario: { select: { id: true } } },
  });
  if (!article) return { error: t("Modda topilmadi") };
  if (article.scenario) return { ok: true };
  if (article.isPlaceholder) return { error: t("Bu moddaning rasmiy matni hali yuklanmagan") };

  try {
    const { data, model } = await generateScenario({
      number: article.number,
      title: article.title,
      text: article.text,
      documentId: article.documentId,
      documentTitle: article.document.title,
    });
    await db.scenario.upsert({
      where: { articleId },
      create: { articleId, data, model },
      update: {},
    });
  } catch {
    return { error: t("Voqeali misolni yaratib bo'lmadi. Birozdan so'ng qayta urinib ko'ring.") };
  }
  revalidatePath(`/cadet/library/${articleId}`);
  return { ok: true };
}
