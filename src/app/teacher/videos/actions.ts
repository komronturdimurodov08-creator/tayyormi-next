"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireRole } from "@/lib/auth/session";
import { createArticleVideo, deleteArticleVideo } from "@/lib/legal/dialogue";

export type VideoResult = { ok?: boolean; error?: string; message?: string };

/** O'qituvchi modda raqamini kiritadi → AI dialog yozadi → ElevenLabs ovozlaydi. */
export async function createVideoAction(_p: VideoResult, fd: FormData): Promise<VideoResult> {
  const user = await requireRole("TEACHER");
  const documentId = String(fd.get("documentId") ?? "");
  const number = String(fd.get("number") ?? "").trim().replace(/-?\s*modda$/i, "");
  if (!number) return { error: "Modda raqamini kiriting" };

  const article = await db.legalArticle.findFirst({
    where: { number, documentId, document: { structureId: user.structureId } },
    select: { id: true, title: true, isPlaceholder: true },
  });
  if (!article) return { error: `${number}-modda topilmadi` };
  if (article.isPlaceholder) return { error: `${number}-moddaning rasmiy matni hali yuklanmagan` };

  try {
    await createArticleVideo(article.id, user.id);
  } catch (e) {
    return { error: e instanceof Error ? e.message : "Video yaratib bo'lmadi" };
  }
  revalidatePath("/teacher/videos");
  revalidatePath(`/cadet/library/${article.id}`);
  return { ok: true, message: `${number}-modda uchun video tayyor` };
}

export async function deleteVideoAction(videoId: string) {
  const user = await requireRole("TEACHER");
  const v = await db.articleVideo.findFirst({
    where: { id: videoId, article: { document: { structureId: user.structureId } } },
    select: { id: true, articleId: true },
  });
  if (!v) return;
  await deleteArticleVideo(v.id);
  revalidatePath("/teacher/videos");
  revalidatePath(`/cadet/library/${v.articleId}`);
}
