"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { getT } from "@/i18n/server";
import { articleSortKey, importLegalDocument } from "@/lib/legal/import";

export type LawResult = { ok: boolean; error?: string; summary?: string };

const MAX_JSON_BYTES = 5 * 1024 * 1024;

/** O'qituvchi panelidagi «JSON import» — data/bojxona-kodeksi.json bilan bir xil format. */
export async function importLawJsonAction(_p: LawResult, fd: FormData): Promise<LawResult> {
  const user = await requireRole("TEACHER");
  const t = await getT();
  const file = fd.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: t("JSON faylni tanlang") };
  if (file.size > MAX_JSON_BYTES) return { ok: false, error: t("Fayl 5 MB dan katta") };

  let json: unknown;
  try {
    json = JSON.parse(await file.text());
  } catch {
    return { ok: false, error: t("Fayl JSON formatida emas. Vergul va qavslarni tekshiring.") };
  }

  try {
    const r = await importLegalDocument(db, user.structureId, json);
    revalidatePath("/teacher", "layout");
    return { ok: true, summary: t("{created} ta yangi, {updated} ta yangilangan modda", { created: r.created, updated: r.updated }) };
  } catch (e) {
    if (e instanceof z.ZodError) {
      const issue = e.issues[0];
      return { ok: false, error: t("Format xatosi: {path} — {msg}", { path: issue?.path.join(".") || t("fayl"), msg: issue?.message ?? "" }) };
    }
    console.error(e);
    return { ok: false, error: t("Import qilib bo'lmadi") };
  }
}

const articleSchema = z.object({
  id: z.string().optional(),
  documentId: z.string().min(1, "Hujjatni tanlang"),
  number: z.string().trim().min(1, "Modda raqamini kiriting").max(20),
  title: z.string().trim().max(300).default(""),
  text: z.string().trim().min(10, "Modda matni juda qisqa"),
  topicId: z.string().optional(),
});

export async function saveArticleAction(_p: LawResult, fd: FormData): Promise<LawResult> {
  const user = await requireRole("TEACHER");
  const t = await getT();
  const parsed = articleSchema.safeParse(Object.fromEntries(fd));
  if (!parsed.success) return { ok: false, error: t(parsed.error.issues[0]?.message ?? "Xatolik") };
  const { id, documentId, number, title, text, topicId } = parsed.data;

  const doc = await db.legalDocument.findFirst({ where: { id: documentId, structureId: user.structureId } });
  if (!doc) return { ok: false, error: t("Hujjat topilmadi") };
  let topic = null;
  if (topicId && topicId !== "none") {
    topic = await db.topic.findFirst({ where: { id: topicId, subject: { structureId: user.structureId } } });
    if (!topic) return { ok: false, error: t("Mavzu topilmadi") };
  }

  const data = {
    number,
    title,
    text,
    sortKey: articleSortKey(number),
    topicId: topic?.id ?? null,
    topicHint: topic?.title ?? null,
    isPlaceholder: false,
  };
  try {
    if (id) {
      const existing = await db.legalArticle.findFirst({ where: { id, documentId } });
      if (!existing) return { ok: false, error: t("Modda topilmadi") };
      await db.legalArticle.update({ where: { id }, data });
    } else {
      await db.legalArticle.create({ data: { documentId, ...data } });
    }
  } catch (e) {
    if (e && typeof e === "object" && "code" in e && e.code === "P2002") {
      return { ok: false, error: t("{n}-modda bu hujjatda allaqachon bor", { n: number }) };
    }
    throw e;
  }
  revalidatePath("/teacher", "layout");
  return { ok: true };
}

export async function deleteArticleAction(articleId: string): Promise<LawResult> {
  const user = await requireRole("TEACHER");
  const t = await getT();
  const article = await db.legalArticle.findFirst({
    where: { id: articleId, document: { structureId: user.structureId } },
  });
  if (!article) return { ok: false, error: t("Modda topilmadi") };
  await db.legalArticle.delete({ where: { id: articleId } });
  revalidatePath("/teacher", "layout");
  return { ok: true };
}
