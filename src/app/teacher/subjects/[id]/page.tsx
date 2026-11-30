import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CalendarDays, ListOrdered } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getT } from "@/i18n/server";
import { CONTROL_LABEL } from "@/lib/teacher";
import { AddTopicForm, ControlDatesForm, DeleteSubjectButton, SubjectTitle, TopicList } from "../subject-client";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Fan") };
}

export default async function SubjectPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("TEACHER");
  const t = await getT();
  const { id } = await params;
  const subject = await db.subject.findFirst({
    where: { id, structureId: user.structureId },
    include: {
      topics: {
        orderBy: { order: "asc" },
        include: { _count: { select: { materials: true, legalArticles: true } } },
      },
      controlEvents: true,
    },
  });
  if (!subject) notFound();

  const dates = Object.fromEntries(subject.controlEvents.map((c) => [c.kind, c.date.toISOString().slice(0, 10)]));
  const byKind = (k: keyof typeof CONTROL_LABEL) => subject.topics.filter((tp) => tp.controlKind === k).length;

  return (
    <>
      <Link href="/teacher/subjects" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> {t("Fanlar")}
      </Link>
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SubjectTitle id={subject.id} name={subject.name} />
        <DeleteSubjectButton id={subject.id} name={subject.name} />
      </div>

      <div className="grid gap-6 2xl:grid-cols-[1fr_22rem]">
        <section className="rounded-xl border bg-card shadow-xs">
          <header className="flex items-center justify-between gap-3 border-b p-4">
            <div className="flex items-center gap-2">
              <ListOrdered className="size-5 text-primary" />
              <h2 className="font-semibold">{t("Mavzular (o'quv reja tartibida)")}</h2>
            </div>
            <span className="text-sm text-muted-foreground">{t("{n} ta", { n: subject.topics.length })}</span>
          </header>
          <TopicList
            topics={subject.topics.map((tp) => ({
              id: tp.id,
              order: tp.order,
              title: tp.title,
              controlKind: tp.controlKind,
              materials: tp._count.materials,
              articles: tp._count.legalArticles,
            }))}
          />
          <AddTopicForm subjectId={subject.id} />
        </section>

        <aside className="grid content-start gap-6 md:grid-cols-2 2xl:grid-cols-1">
          <section className="rounded-xl border bg-card p-5 shadow-xs">
            <div className="mb-4 flex items-center gap-2">
              <CalendarDays className="size-5 text-primary" />
              <h2 className="font-semibold">{t("Nazorat sanalari")}</h2>
            </div>
            <ControlDatesForm subjectId={subject.id} dates={dates} />
          </section>

          <section className="rounded-xl border bg-card p-5 shadow-xs">
            <h2 className="mb-3 font-semibold">{t("Mavzular taqsimoti")}</h2>
            <dl className="space-y-2 text-sm">
              {(Object.keys(CONTROL_LABEL) as (keyof typeof CONTROL_LABEL)[]).map((k) => (
                <div key={k} className="flex items-center justify-between">
                  <dt className="text-muted-foreground">{t(CONTROL_LABEL[k])}</dt>
                  <dd className="font-semibold tabular-nums">{t("{n} ta mavzu", { n: byKind(k) })}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-xs text-muted-foreground">
              {t("Kursant «2-oraliq»ga tayyorlansa, 1- va 2-oraliq mavzulari birga olinadi.")}
            </p>
          </section>
        </aside>
      </div>
    </>
  );
}
