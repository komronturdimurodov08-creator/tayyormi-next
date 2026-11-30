import "server-only";
import { db } from "@/lib/db";
import type { CurrentUser } from "@/lib/auth/session";

/**
 * O'qituvchi faqat o'z tuzilmasidagi fan/mavzu bilan ishlaydi.
 * Bu yordamchilar topilmasa xato tashlaydi — action ichida ushlanadi.
 */

export class AccessError extends Error {}

export async function assertSubject(user: CurrentUser, subjectId: string) {
  const subject = await db.subject.findFirst({ where: { id: subjectId, structureId: user.structureId } });
  if (!subject) throw new AccessError("Fan topilmadi");
  return subject;
}

export async function assertTopic(user: CurrentUser, topicId: string) {
  const topic = await db.topic.findFirst({
    where: { id: topicId, subject: { structureId: user.structureId } },
  });
  if (!topic) throw new AccessError("Mavzu topilmadi");
  return topic;
}

export const CONTROL_LABEL = {
  ORALIQ_1: "1-oraliq",
  ORALIQ_2: "2-oraliq",
  YAKUNIY: "Yakuniy",
} as const;

export const CONTROL_KINDS = ["ORALIQ_1", "ORALIQ_2", "YAKUNIY"] as const;
