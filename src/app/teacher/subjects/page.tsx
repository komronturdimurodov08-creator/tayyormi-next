import Link from "next/link";
import { BookOpen, CalendarClock, ChevronRight, Layers } from "lucide-react";
import { PageHeader } from "@/components/shell/app-shell";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { CONTROL_LABEL } from "@/lib/teacher";
import { getT } from "@/i18n/server";
import { CreateSubjectDialog } from "./subject-client";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Fanlar va mavzular") };
}

export default async function SubjectsPage() {
  const user = await requireRole("TEACHER");
  const t = await getT();
  const today = new Date(new Date().toDateString());
  const subjects = await db.subject.findMany({
    where: { structureId: user.structureId },
    orderBy: { createdAt: "asc" },
    include: {
      _count: { select: { topics: true } },
      controlEvents: { where: { date: { gte: today } }, orderBy: { date: "asc" }, take: 1 },
    },
  });

  return (
    <>
      <PageHeader
        title={t("Fanlar va mavzular")}
        description={t("O'quv reja tartibida mavzular va ularning nazoratlarga taqsimlanishi")}
        actions={<CreateSubjectDialog />}
      />
      {subjects.length === 0 ? (
        <div className="flex flex-col items-center rounded-xl border border-dashed bg-card px-6 py-16 text-center">
          <BookOpen className="size-10 text-muted-foreground" />
          <p className="mt-3 font-medium">{t("Hali fan yo'q")}</p>
          <p className="text-sm text-muted-foreground">{t("Birinchi fanni yarating, so'ng mavzularni kiriting")}</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {subjects.map((s) => {
            const next = s.controlEvents[0];
            const days = next ? Math.ceil((next.date.getTime() - Date.now()) / 86_400_000) : null;
            return (
              <Link
                key={s.id}
                href={`/teacher/subjects/${s.id}`}
                className="group flex flex-col rounded-xl border bg-card p-5 shadow-xs transition hover:border-primary/30 hover:shadow-md"
              >
                <div className="flex items-start justify-between gap-3">
                  <span className="grid size-11 place-items-center rounded-xl bg-primary text-gold">
                    <BookOpen className="size-5" />
                  </span>
                  <ChevronRight className="size-5 text-muted-foreground transition group-hover:translate-x-0.5" />
                </div>
                <h2 className="mt-4 text-lg font-semibold">{s.name}</h2>
                <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <Layers className="size-4" /> {t("{n} ta mavzu", { n: s._count.topics })}
                  </span>
                  {next && (
                    <span className="inline-flex items-center gap-1.5">
                      <CalendarClock className="size-4" /> {t(CONTROL_LABEL[next.kind])}: {t("{n} kun", { n: days ?? 0 })}
                    </span>
                  )}
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </>
  );
}
