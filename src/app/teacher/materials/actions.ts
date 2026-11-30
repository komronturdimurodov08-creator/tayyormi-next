"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { getT } from "@/i18n/server";
import { AccessError, assertTopic } from "@/lib/teacher";
import { chunkText } from "@/lib/materials/chunk";
import { detectKind, extractText, ExtractError, MAX_UPLOAD_BYTES } from "@/lib/materials/extract";

export type UploadResult = { ok: boolean; error?: string; chunks?: number };

const MAX_TEXT = 400_000; // ~200 bet
const MAX_CHUNKS = 500;

/**
 * Material yuklash: PDF/DOCX fayl yoki qo'lda kiritilgan matn.
 * Matn ajratiladi -> tozalanadi -> bo'laklarga bo'linadi -> bazaga yoziladi.
 */
export async function uploadMaterialAction(_p: UploadResult, fd: FormData): Promise<UploadResult> {
  const user = await requireRole("TEACHER");
  const t = await getT();
  try {
    const topicId = z.string().min(1, "Mavzuni tanlang").parse(fd.get("topicId"));
    await assertTopic(user, topicId);
    const mode = fd.get("mode") === "text" ? "text" : "file";

    let title = String(fd.get("title") ?? "").trim();
    let raw: string;
    let source: "PDF" | "DOCX" | "TEXT";
    let fileName: string | null = null;

    if (mode === "file") {
      const file = fd.get("file");
      if (!(file instanceof File) || file.size === 0) return { ok: false, error: t("Faylni tanlang") };
      if (file.size > MAX_UPLOAD_BYTES) return { ok: false, error: t("Fayl 4 MB dan katta. Uni bo'lib yuklang.") };
      const kind = detectKind(file.name, file.type);
      if (!kind) return { ok: false, error: t("Faqat PDF yoki DOCX fayl qabul qilinadi") };
      raw = await extractText(kind, Buffer.from(await file.arrayBuffer()));
      source = kind;
      fileName = file.name;
      if (!title) title = file.name.replace(/\.(pdf|docx)$/i, "");
    } else {
      raw = String(fd.get("text") ?? "");
      source = "TEXT";
      if (!title) return { ok: false, error: t("Material nomini kiriting") };
    }

    if (raw.length > MAX_TEXT) return { ok: false, error: t("Matn juda katta. Uni bir necha qismga bo'lib yuklang.") };
    const chunks = chunkText(raw);
    if (chunks.length === 0) {
      return { ok: false, error: t("Matn topilmadi. PDF skaner bo'lsa, matnni qo'lda kiriting.") };
    }
    if (chunks.length > MAX_CHUNKS) return { ok: false, error: t("Material juda katta. Uni bo'lib yuklang.") };

    await db.material.create({
      data: {
        topicId,
        title: title.slice(0, 200),
        source,
        fileName,
        createdById: user.id,
        chunks: { create: chunks.map((text, i) => ({ topicId, index: i + 1, text })) },
      },
    });
    revalidatePath("/teacher", "layout");
    return { ok: true, chunks: chunks.length };
  } catch (e) {
    if (e instanceof ExtractError || e instanceof AccessError) return { ok: false, error: t(e.message) };
    if (e instanceof z.ZodError) return { ok: false, error: t(e.issues[0]?.message ?? "Xatolik") };
    console.error(e);
    return { ok: false, error: t("Materialni saqlab bo'lmadi") };
  }
}

export async function deleteMaterialAction(materialId: string): Promise<UploadResult> {
  const user = await requireRole("TEACHER");
  const t = await getT();
  const material = await db.material.findFirst({
    where: { id: materialId, topic: { subject: { structureId: user.structureId } } },
  });
  if (!material) return { ok: false, error: t("Material topilmadi") };
  await db.material.delete({ where: { id: materialId } });
  revalidatePath("/teacher", "layout");
  return { ok: true };
}
