import Link from "next/link";
import type { Prisma } from "@prisma/client";
import Image from "next/image";
import { ArrowLeft, BookOpen, Clapperboard, Download, ExternalLink, Library, ListOrdered, Search, SearchX } from "lucide-react";
import { PageHeader } from "@/components/shell/app-shell";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { cn } from "@/lib/utils";
import { getT } from "@/i18n/server";
import { documentPdf } from "@/lib/legal/documents";

/** Kitob muqovalari: hujjat nomida kalit so'z bo'lsa rasm ko'rsatiladi. */
const COVERS: { match: string; src: string }[] = [{ match: "bojxona kodeksi", src: "/images/books/customs-code.jpg" }];
const coverOf = (title: string) => COVERS.find((c) => title.toLowerCase().includes(c.match))?.src;

/** Hali yuklanmagan kitoblar: javonda «tez orada» holatida turadi. */
const UPCOMING = [
  { title: "Jinoyat kodeksi", tone: "from-[oklch(0.32_0.1_20)] to-[oklch(0.22_0.08_20)]" },
  { title: "Ma'muriy javobgarlik to'g'risidagi kodeks", tone: "from-[oklch(0.33_0.09_262)] to-[oklch(0.22_0.07_262)]" },
  { title: "Soliq kodeksi", tone: "from-[oklch(0.34_0.07_160)] to-[oklch(0.22_0.05_160)]" },
];

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Jonli kutubxona") };
}

export default async function LibraryPage({ searchParams }: { searchParams: Promise<{ doc?: string; q?: string; view?: string }> }) {
  const user = await requireRole("CADET");
  const t = await getT();
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";

  const documents = await db.legalDocument.findMany({
    where: { structureId: user.structureId },
    orderBy: { title: "asc" },
    include: { _count: { select: { articles: true } } },
  });
  const doc = documents.find((d) => d.id === sp.doc);
  const pdf = doc ? documentPdf(doc) : null;
  // Kitob ochilganda avval PDF ko'rinadi; qidiruv yoki «Moddalar» yorlig'i — moddalar ro'yxati
  const view = pdf && !q && sp.view !== "articles" ? "pdf" : "articles";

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
  const articles = doc && view === "articles"
    ? await db.legalArticle.findMany({
        where,
        orderBy: [{ sortKey: "asc" }, { number: "asc" }],
        select: {
          id: true,
          number: true,
          title: true,
          text: true,
          isPlaceholder: true,
          scenario: { select: { id: true } },
          videos: { where: { status: "APPROVED" }, select: { id: true } },
        },
        take: 300,
      })
    : [];

  return (
    <>
      <PageHeader
        title={t("Jonli kutubxona")}
        description={t("Qonun hujjatlari moddalarini videorolik va voqeali misollar orqali o'rganing")}
      />

      {documents.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed bg-card px-6 py-16 text-center">
          <Library className="size-10 text-muted-foreground" />
          <p className="mt-3 font-medium">{t("Hali hujjat yuklanmagan")}</p>
          <p className="text-sm text-muted-foreground">{t("O'qituvchi normativ hujjatlarni qo'shgach, shu yerda ko'rinadi.")}</p>
        </div>
      ) : !doc ? (
        <div className="grid grid-cols-2 gap-5 sm:grid-cols-3 lg:grid-cols-4">
          {documents.map((d) => {
            const cover = coverOf(d.title);
            return (
              <Link
                key={d.id}
                href={`?doc=${d.id}`}
                className="group flex flex-col rounded-xl border bg-card p-3 shadow-xs transition hover:-translate-y-1 hover:shadow-md"
              >
                <div className="relative aspect-[3/4] overflow-hidden rounded-lg bg-white">
                  {cover ? (
                    <Image src={cover} alt={d.title} fill sizes="(min-width:1024px) 22vw, 45vw" className="object-contain p-1" />
                  ) : (
                    <div className="grid size-full place-items-center bg-primary p-4 text-center text-sm font-semibold text-primary-foreground">{d.title}</div>
                  )}
                </div>
                <p className="mt-3 line-clamp-2 text-sm font-semibold">{d.title}</p>
                <p className="text-xs text-muted-foreground">{t("{n} ta modda", { n: d._count.articles })}</p>
              </Link>
            );
          })}
          {UPCOMING.map((b) => (
            <div key={b.title} className="flex flex-col rounded-xl border border-dashed bg-card p-3 opacity-80">
              <div className={cn("relative grid aspect-[3/4] place-items-center overflow-hidden rounded-lg bg-gradient-to-br p-5 text-center", b.tone)}>
                <div className="absolute inset-2 rounded-md border border-gold/60" />
                <p className="text-base leading-snug font-bold text-gold">{b.title}</p>
              </div>
              <p className="mt-3 line-clamp-2 text-sm font-semibold">{b.title}</p>
              <p className="text-xs text-muted-foreground">{t("tez orada")}</p>
            </div>
          ))}
        </div>
      ) : (
        <>
          <Link href="/cadet/library" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" />
            {t("Kitoblar javoni")}
          </Link>
          <div className="rounded-xl border bg-card shadow-xs">
            <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <h2 className="truncate font-semibold">{doc.title}</h2>
                <p className="text-xs text-muted-foreground">{t("{n} ta modda", { n: doc._count.articles })}</p>
              </div>
              {pdf && (
                <div className="inline-flex shrink-0 rounded-lg border bg-muted p-0.5 text-sm">
                  <Link
                    href={`?doc=${doc.id}`}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 transition",
                      view === "pdf" ? "bg-background font-medium shadow-xs" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <BookOpen className="size-4" />
                    {t("Kitob (PDF)")}
                  </Link>
                  <Link
                    href={`?doc=${doc.id}&view=articles`}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 transition",
                      view === "articles" ? "bg-background font-medium shadow-xs" : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <ListOrdered className="size-4" />
                    {t("Moddalar")}
                  </Link>
                </div>
              )}
              <form className="relative w-full sm:w-72">
                <input type="hidden" name="doc" value={doc.id} />
                <input type="hidden" name="view" value="articles" />
                <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                <input
                  name="q"
                  defaultValue={q}
                  placeholder={t("Modda raqami yoki so'z")}
                  className="h-9 w-full rounded-lg border bg-background pr-3 pl-9 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
                />
              </form>
            </div>

            {view === "pdf" && pdf ? (
              <div>
                <iframe src={`${pdf}#view=FitH`} title={doc.title} className="block h-[80vh] w-full bg-muted" />
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t px-4 py-2 text-sm">
                  <a href={pdf} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-primary hover:underline">
                    <ExternalLink className="size-4" />
                    {t("Yangi oynada ochish")}
                  </a>
                  <a href={pdf} download className="inline-flex items-center gap-1.5 text-primary hover:underline">
                    <Download className="size-4" />
                    {t("Yuklab olish")}
                  </a>
                  <span className="text-xs text-muted-foreground">
                    {t("Video va voqeali misollar faqat shu hujjat matni asosida tayyorlanadi.")}
                  </span>
                </div>
              </div>
            ) : articles.length === 0 ? (
              <div className="flex flex-col items-center px-6 py-14 text-center">
                <SearchX className="size-9 text-muted-foreground" />
                <p className="mt-2 text-sm text-muted-foreground">{t("Modda topilmadi")}</p>
              </div>
            ) : (
              <ul className="divide-y">
                {articles.map((a) => (
                  <li key={a.id}>
                    <Link href={`/cadet/library/${a.id}`} className="flex gap-4 px-4 py-3 transition hover:bg-muted/50">
                      <span className="grid h-9 min-w-12 shrink-0 place-items-center rounded-lg bg-primary px-2 text-sm font-bold text-gold tabular-nums">
                        {a.number}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">{a.isPlaceholder ? t("Matn hali yuklanmagan") : a.title || t("Sarlavhasiz")}</p>
                        {!a.isPlaceholder && <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{a.text}</p>}
                      </div>
                      {(a.videos.length > 0 || a.scenario) && (
                        <span className="mt-1 inline-flex h-fit shrink-0 items-center gap-1 rounded bg-secondary px-1.5 py-0.5 text-xs text-secondary-foreground">
                          <Clapperboard className="size-3" />
                          {a.videos.length > 0 ? t("Video") : t("Voqea")}
                        </span>
                      )}
                    </Link>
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
