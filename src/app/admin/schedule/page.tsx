import Link from "next/link";
import { CalendarDays, UsersRound } from "lucide-react";
import { PageHeader } from "@/components/shell/app-shell";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { INTL_LOCALE } from "@/i18n";
import { getLocale, getT } from "@/i18n/server";
import { cn } from "@/lib/utils";
import { ChangeDialog, ChangesList, CopyScheduleDialog, WeekEditor } from "./schedule-client";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Dars jadvali") };
}

export default async function SchedulePage({ searchParams }: { searchParams: Promise<{ g?: string }> }) {
  const admin = await requireRole("ADMIN");
  const t = await getT();
  const locale = await getLocale();
  const sp = await searchParams;

  const groups = await db.group.findMany({
    where: { structureId: admin.structureId },
    orderBy: { name: "asc" },
    select: { id: true, name: true, _count: { select: { lessons: { where: { date: null } }, users: true } } },
  });
  const group = groups.find((g) => g.id === sp.g) ?? groups[0];

  if (!group) {
    return (
      <>
        <PageHeader title={t("Dars jadvali")} description={t("Haftalik jadval va bir martalik o'zgarishlar")} />
        <div className="flex flex-col items-center rounded-xl border border-dashed bg-card px-6 py-16 text-center">
          <UsersRound className="size-10 text-muted-foreground" />
          <p className="mt-3 font-medium">{t("Hali guruh yo'q")}</p>
          <p className="text-sm text-muted-foreground">{t("Jadval guruh uchun tuziladi. Avval guruh yarating.")}</p>
          <Link href="/admin/groups" className="mt-4 text-sm font-semibold text-primary hover:underline">
            {t("Guruhlar")} →
          </Link>
        </div>
      </>
    );
  }

  const now = new Date();
  const todayUtc = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const [weekly, changes, subjects] = await Promise.all([
    db.lesson.findMany({ where: { groupId: group.id, date: null }, orderBy: [{ weekday: "asc" }, { slot: "asc" }] }),
    db.lesson.findMany({
      where: { groupId: group.id, date: { gte: todayUtc } },
      orderBy: [{ date: "asc" }, { slot: "asc" }],
    }),
    db.subject.findMany({ where: { structureId: admin.structureId }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);

  const lessons = weekly.map((l) => ({
    id: l.id,
    weekday: l.weekday,
    slot: l.slot,
    title: l.title,
    kind: l.kind,
    room: l.room ?? "",
    subjectId: l.subjectId ?? "",
  }));
  const changeRows = changes.map((l) => ({
    id: l.id,
    date: l.date!.toISOString().slice(0, 10),
    dateLabel: l.date!.toLocaleDateString(INTL_LOCALE[locale], { weekday: "short", day: "numeric", month: "long", timeZone: "UTC" }),
    slot: l.slot,
    title: l.title,
    kind: l.kind,
    room: l.room ?? "",
    note: l.note ?? "",
    isCancelled: l.isCancelled,
  }));
  const titles = [...new Set([...subjects.map((s) => s.name), ...weekly.map((l) => l.title)])].sort();

  return (
    <>
      <PageHeader
        title={t("Dars jadvali")}
        description={t("Haftalik jadval va bir martalik o'zgarishlar. Kursantlar o'z guruhi jadvalini ko'radi.")}
        actions={
          <>
            <CopyScheduleDialog groupId={group.id} groupName={group.name} sources={groups.filter((g) => g.id !== group.id && g._count.lessons > 0).map((g) => ({ id: g.id, name: g.name }))} />
            <ChangeDialog groupId={group.id} lessons={lessons} subjects={subjects} titles={titles} />
          </>
        }
      />

      {/* Guruh tanlash */}
      <nav aria-label={t("Guruhlar")} className="mb-5 flex flex-wrap gap-2">
        {groups.map((g) => (
          <Link
            key={g.id}
            href={`/admin/schedule?g=${g.id}`}
            aria-current={g.id === group.id ? "page" : undefined}
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-3.5 py-2 text-sm font-semibold transition",
              g.id === group.id ? "border-primary bg-primary text-primary-foreground" : "bg-card text-[#55607a] hover:border-primary/30",
            )}
          >
            <CalendarDays className="size-4" />
            {g.name}
            <span className={cn("rounded-full px-1.5 text-xs tabular-nums", g.id === group.id ? "bg-white/15" : "bg-muted")}>
              {g._count.lessons}
            </span>
          </Link>
        ))}
      </nav>

      <div className="grid gap-[18px] xl:grid-cols-[minmax(0,1fr)_320px]">
        <section className="min-w-0 overflow-x-auto rounded-[18px] border bg-card p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold">{t("{name} — haftalik jadval", { name: group.name })}</h2>
            <p className="text-xs text-muted-foreground">{t("Katakni bosing: dars qo'shish yoki tahrirlash")}</p>
          </div>
          <WeekEditor groupId={group.id} lessons={lessons} subjects={subjects} titles={titles} />
        </section>

        <section className="min-w-0 rounded-[18px] border bg-card p-5">
          <h2 className="mb-1 text-base font-bold">{t("Yaqin o'zgarishlar")}</h2>
          <p className="mb-3 text-xs text-muted-foreground">{t("Bir martalik: xona ko'chishi, almashtirish yoki bekor qilish")}</p>
          <ChangesList rows={changeRows} />
        </section>
      </div>
    </>
  );
}
