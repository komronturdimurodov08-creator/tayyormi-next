import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, FileText } from "lucide-react";
import { PageHeader } from "@/components/shell/app-shell";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { scenarioSchema } from "@/lib/legal/scenario";
import { dialogueSchema } from "@/lib/legal/dialogue";
import { DialoguePlayer } from "@/components/legal/dialogue-player";
import { GenerateScenario, ScenarioPlayer } from "./scenario-player";
import { getT } from "@/i18n/server";
import { documentPdf } from "@/lib/legal/documents";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Modda") };
}

/** YouTube havolasidan embed manzilini oladi; boshqa domen bo'lsa null. */
function youtubeEmbed(url: string) {
  try {
    const u = new URL(url);
    let id: string | null = null;
    if (u.hostname === "youtu.be") id = u.pathname.slice(1);
    else if (u.hostname.endsWith("youtube.com")) id = u.searchParams.get("v") ?? u.pathname.split("/").pop() ?? null;
    return id && /^[\w-]{6,20}$/.test(id) ? `https://www.youtube-nocookie.com/embed/${id}` : null;
  } catch {
    return null;
  }
}

export default async function ArticlePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("CADET");
  const t = await getT();
  const { id } = await params;
  const article = await db.legalArticle.findFirst({
    where: { id, document: { structureId: user.structureId } },
    include: {
      document: { select: { id: true, title: true, sourceUrl: true } },
      scenario: true,
      videos: { where: { status: "APPROVED" }, orderBy: { createdAt: "asc" } },
    },
  });
  if (!article) notFound();

  const parsed = article.scenario ? scenarioSchema.safeParse(article.scenario.data) : null;
  const scenario = parsed?.success ? parsed.data : null;
  const dialogueVideo = article.videos.find((v) => v.kind === "AI_GENERATED" && dialogueSchema.safeParse(v.script).success);
  const dialogue = dialogueVideo ? dialogueSchema.parse(dialogueVideo.script) : null;
  const fileVideos = article.videos.filter((v) => v.kind !== "AI_GENERATED");
  const pdf = documentPdf(article.document);

  return (
    <>
      <Link
        href={`/cadet/library?doc=${article.document.id}`}
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" />
        {article.document.title}
      </Link>
      <PageHeader
        title={`${t("{n}-modda", { n: article.number })}${article.isPlaceholder ? "" : `. ${article.title}`}`}
        description={article.document.title}
      />

      <div className="space-y-6">
        {article.isPlaceholder ? (
          <div className="rounded-xl border border-dashed bg-card p-6 text-sm text-muted-foreground">
            {t("Bu moddaning rasmiy matni hali yuklanmagan.")}
          </div>
        ) : (
          <>
            <section>
              <h2 className="mb-3 text-lg font-semibold">{t("Voqeali misol")}</h2>
              {dialogue ? (
                <DialoguePlayer data={dialogue} />
              ) : scenario ? (
                <ScenarioPlayer title={scenario.title} scenes={scenario.scenes} keyPoints={scenario.keyPoints} />
              ) : (
                <GenerateScenario articleId={article.id} />
              )}
            </section>

            {fileVideos.length > 0 && (
              <section>
                <h2 className="mb-3 text-lg font-semibold">{t("Videodarslik")}</h2>
                <div className="grid gap-4 md:grid-cols-2">
                  {fileVideos.map((v) => {
                    const embed = v.kind === "YOUTUBE" && v.url ? youtubeEmbed(v.url) : null;
                    return (
                      <div key={v.id} className="aspect-video overflow-hidden rounded-xl border bg-black">
                        {embed ? (
                          <iframe
                            src={embed}
                            title={t("Videodarslik")}
                            allowFullScreen
                            loading="lazy"
                            className="size-full"
                          />
                        ) : v.kind === "UPLOAD_MP4" && v.url ? (
                          <video src={v.url} controls preload="metadata" className="size-full" />
                        ) : null}
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            <section>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold">{t("Modda matni")}</h2>
                {pdf && (
                  <a
                    href={article.pdfPage ? `${pdf}#page=${article.pdfPage}` : pdf}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm text-primary hover:underline"
                  >
                    <FileText className="size-4" />
                    {article.pdfPage ? t("PDF'da ko'rish ({n}-bet)", { n: article.pdfPage }) : t("Kitob (PDF)")}
                  </a>
                )}
              </div>
              <div className="rounded-xl border bg-card p-5 text-[15px] leading-relaxed whitespace-pre-line shadow-xs">
                {article.text}
              </div>
            </section>
          </>
        )}
      </div>
    </>
  );
}
