import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/shell/app-shell";
import { DialoguePlayer } from "@/components/legal/dialogue-player";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { dialogueSchema } from "@/lib/legal/dialogue";

export const metadata = { title: "Video ko'rinishi" };

export default async function PreviewPage({ params }: { params: Promise<{ articleId: string }> }) {
  const user = await requireRole("TEACHER");
  const { articleId } = await params;
  const video = await db.articleVideo.findFirst({
    where: { articleId, kind: "AI_GENERATED", article: { document: { structureId: user.structureId } } },
    include: { article: { select: { number: true, title: true } } },
  });
  const parsed = video ? dialogueSchema.safeParse(video.script) : null;
  if (!video || !parsed?.success) notFound();

  return (
    <>
      <Link href="/teacher/videos" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" />
        Modda videolari
      </Link>
      <PageHeader title={`${video.article.number}-modda. ${video.article.title}`} description={parsed.data.title} />
      <DialoguePlayer data={parsed.data} />
      {parsed.data.notes && parsed.data.notes.length > 0 && (
        <div className="mt-6 rounded-xl border border-gold/50 bg-gold/10 p-4 text-sm">
          <p className="font-semibold">Aniqlashtirish kerak (AI noaniq deb topgan joylar)</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-muted-foreground">
            {parsed.data.notes.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}
