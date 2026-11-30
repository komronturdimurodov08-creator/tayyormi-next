import Link from "next/link";
import { BookOpen, FileText, FileType2, Type } from "lucide-react";
import { PageHeader } from "@/components/shell/app-shell";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { INTL_LOCALE } from "@/i18n";
import { getLocale, getT } from "@/i18n/server";
import { CONTROL_LABEL } from "@/lib/teacher";
import { DeleteMaterialButton, SubjectSwitcher, UploadMaterialDialog } from "./material-client";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Materiallar") };
}

const SOURCE_ICON = { PDF: FileType2, DOCX: FileText, TEXT: Type };

export default async function MaterialsPage({ searchParams }: { searchParams: Promise<{ subject?: string }> }) {
  const user = await requireRole("TEACHER");
  const t = await getT();
  const locale = await getLocale();
  const sp = await searchParams;
  const subjects = await db.subject.findMany({
    where: { structureId: user.structureId },
    orderBy: { createdAt: "asc" },
    select: { id: true, name: true },
  });
  const subject = subjects.find((s) => s.id === sp.subject) ?? subjects[0];

  if (!subject) {
    return (
      <>
        <PageHeader title={t("Materiallar")} />
        <div className="flex flex-col items-center rounded-xl border border-dashed bg-card px-6 py-16 text-center">
          <BookOpen className="size-10 text-muted-foreground" />
          <p className="mt-3 font-medium">{t("Avval fan va mavzular yarating")}</p>
          <Link href="/teacher/subjects" className="mt-2 text-sm font-medium text-primary underline-offset-4 hover:underline">
            {t("Fanlar bo'limiga o'tish")}
          </Link>
        </div>
      </>
    );
  }

  const topics = await db.topic.findMany({
    where: { subjectId: subject.id },
    orderBy: { order: "asc" },
    include: {
      materials: {
        orderBy: { createdAt: "desc" },
        include: { _count: { select: { chunks: true } } },
      },
    },
  });
  const total = topics.reduce((n, tp) => n + tp.materials.length, 0);

  return (
    <>
      <PageHeader
        title={t("Materiallar")}
        description={t("Mavzuga PDF/DOCX yuklang yoki matnni kiriting. Tizim matnni bo'laklarga bo'lib saqlaydi — AI faqat shu matnlarga tayanadi.")}
        actions={<UploadMaterialDialog topics={topics.map((tp) => ({ id: tp.id, title: `${tp.order}. ${tp.title}` }))} />}
      />

      <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SubjectSwitcher subjects={subjects} current={subject.id} />
        <p className="text-sm text-muted-foreground">
          {t("{topics} ta mavzu · {total} ta material", { topics: topics.length, total })}
        </p>
      </div>

      <div className="space-y-4">
        {topics.map((tp) => (
          <section key={tp.id} className="rounded-xl border bg-card shadow-xs">
            <header className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3">
              <h2 className="font-semibold">
                <span className="mr-2 text-muted-foreground tabular-nums">{tp.order}.</span>
                {tp.title}
              </h2>
              <span className="rounded-md bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                {t(CONTROL_LABEL[tp.controlKind])}
              </span>
            </header>
            {tp.materials.length === 0 ? (
              <p className="px-4 py-4 text-sm text-muted-foreground">{t("Material yo'q — bu mavzu bo'yicha savollar tuzilmaydi.")}</p>
            ) : (
              <ul className="divide-y">
                {tp.materials.map((m) => {
                  const Icon = SOURCE_ICON[m.source];
                  return (
                    <li key={m.id} className="flex items-center gap-3 px-4 py-3">
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary">
                        <Icon className="size-4" />
                      </span>
                      <Link href={`/teacher/materials/${m.id}`} className="min-w-0 flex-1 hover:underline">
                        <p className="truncate text-sm font-medium">{m.title}</p>
                        <p className="text-xs text-muted-foreground">
                          {m.source} · {t("{n} bo'lak", { n: m._count.chunks })} · {m.createdAt.toLocaleDateString(INTL_LOCALE[locale])}
                        </p>
                      </Link>
                      <DeleteMaterialButton id={m.id} title={m.title} />
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        ))}
      </div>
    </>
  );
}
