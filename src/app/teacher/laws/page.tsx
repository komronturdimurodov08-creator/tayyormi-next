import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { AlertTriangle, ExternalLink, Scale, SearchX } from "lucide-react";
import { PageHeader } from "@/components/shell/app-shell";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { cn } from "@/lib/utils";
import { getT } from "@/i18n/server";
import { ArticleActions, ArticleDialog, ArticleSearch, ImportJsonDialog } from "./law-client";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Normativ hujjatlar") };
}

export default async function LawsPage({ searchParams }: { searchParams: Promise<{ doc?: string; q?: string }> }) {
  const user = await requireRole("TEACHER");
  const t = await getT();
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";

  const [documents, topics] = await Promise.all([
    db.legalDocument.findMany({
      where: { structureId: user.structureId },
      orderBy: { title: "asc" },
      include: { _count: { select: { articles: true } } },
    }),
    db.topic.findMany({
      where: { subject: { structureId: user.structureId } },
      orderBy: [{ subject: { createdAt: "asc" } }, { order: "asc" }],
      select: { id: true, title: true, order: true },
    }),
  ]);
  const doc = documents.find((d) => d.id === sp.doc) ?? documents[0];
  const topicOptions = topics.map((tp) => ({ id: tp.id, title: `${tp.order}. ${tp.title}` }));
  const docOptions = documents.map((d) => ({ id: d.id, title: d.title }));

  const where: Prisma.LegalArticleWhereInput = {
    documentId: doc?.id ?? "-",
    ...(q && {
      OR: [
        { number: { startsWith: q } },
        { title: { contains: q, mode: "insensitive" } },
        { text: { contains: q, mode: "insensitive" } },
      ],
    }),
  };
  const [articles, placeholders] = await Promise.all([
    db.legalArticle.findMany({
      where,
      orderBy: [{ sortKey: "asc" }, { number: "asc" }],
      include: { topic: { select: { title: true, order: true } } },
      take: 300,
    }),
    db.legalArticle.count({ where: { documentId: doc?.id ?? "-", isPlaceholder: true } }),
  ]);

  return (
    <>
      <PageHeader
        title={t("Normativ hujjatlar")}
        description={t("AI faqat shu yerdagi moddalarga tayanadi. Bazada yo'q moddaga havola qilingan savol rad etiladi.")}
        actions={
          <>
            <ImportJsonDialog />
            {doc && <ArticleDialog documents={docOptions} topics={topicOptions} defaultDocumentId={doc.id} />}
          </>
        }
      />

      {documents.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed bg-card px-6 py-16 text-center">
          <Scale className="size-10 text-muted-foreground" />
          <p className="mt-3 font-medium">{t("Hali normativ hujjat yo'q")}</p>
          <p className="text-sm text-muted-foreground">{t("«JSON import» orqali Bojxona kodeksini yuklang")}</p>
        </div>
      ) : (
        <>
          {documents.length > 1 && (
            <div className="mb-4 flex gap-1 overflow-x-auto rounded-lg bg-muted p-1">
              {documents.map((d) => (
                <Link
                  key={d.id}
                  href={`?doc=${d.id}`}
                  className={cn(
                    "shrink-0 rounded-md px-3 py-1.5 text-sm font-medium",
                    d.id === doc?.id ? "bg-card shadow-sm" : "text-muted-foreground",
                  )}
                >
                  {d.title} ({d._count.articles})
                </Link>
              ))}
            </div>
          )}

          {placeholders > 0 && (
            <div className="mb-4 flex items-start gap-3 rounded-xl border border-gold/50 bg-gold/10 p-4 text-sm">
              <AlertTriangle className="mt-0.5 size-5 shrink-0 text-gold-foreground" />
              <div>
                <p className="font-semibold">{t("Hozir {n} ta namuna modda turibdi", { n: placeholders })}</p>
                <p className="text-muted-foreground">
                  {t("lex.uz'dagi rasmiy matnni data/bojxona-kodeksi.json formatida tayyorlab, «JSON import» orqali yuklang. Haqiqiy moddalar kelganda namunalar o'zi o'chadi.")}
                </p>
              </div>
            </div>
          )}

          <div className="rounded-xl border bg-card shadow-xs">
            <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h2 className="truncate font-semibold">{doc?.title}</h2>
                <p className="text-xs text-muted-foreground">
                  {t("{n} ta modda", { n: doc?._count.articles ?? 0 })}
                  {doc?.sourceUrl && (
                    <>
                      {" · "}
                      <a href={doc.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-primary hover:underline">
                        {t("manba")} <ExternalLink className="size-3" />
                      </a>
                    </>
                  )}
                </p>
              </div>
              <ArticleSearch q={q} />
            </div>

            {articles.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-14 text-center">
                <SearchX className="size-9 text-muted-foreground" />
                <p className="mt-2 text-sm text-muted-foreground">{t("Modda topilmadi")}</p>
              </div>
            ) : (
              <ul className="divide-y">
                {articles.map((a) => (
                  <li key={a.id} className="flex gap-4 px-4 py-3">
                    <span className="grid h-9 min-w-12 shrink-0 place-items-center rounded-lg bg-primary px-2 text-sm font-bold text-gold tabular-nums">
                      {a.number}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={cn("font-medium", a.isPlaceholder && "text-gold-foreground italic")}>{a.title || t("Sarlavhasiz")}</p>
                      <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{a.text}</p>
                      <p className="mt-1 text-xs">
                        {a.topic ? (
                          <span className="rounded bg-secondary px-1.5 py-0.5 text-secondary-foreground">
                            {a.topic.order}. {a.topic.title}
                          </span>
                        ) : (
                          <span className="text-muted-foreground">{t("Mavzuga bog'lanmagan")}{a.topicHint ? ` («${a.topicHint}»)` : ""}</span>
                        )}
                      </p>
                    </div>
                    <ArticleActions
                      article={{
                        id: a.id,
                        documentId: a.documentId,
                        number: a.number,
                        title: a.title,
                        text: a.text,
                        topicId: a.topicId,
                      }}
                      documents={docOptions}
                      topics={topicOptions}
                    />
                  </li>
                ))}
              </ul>
            )}
          </div>
        </>
      )}
    </>
  );
}
