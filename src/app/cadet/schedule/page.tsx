import Link from "next/link";
import type { Lesson, LessonKind } from "@prisma/client";
import { CalendarDays, CalendarX2, ChevronLeft, ChevronRight, Clock, DoorOpen } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { CONTROL_LABEL } from "@/lib/teacher";
import { courseOf } from "@/lib/groups";
import {
  KIND_STYLE,
  SLOTS,
  addDays,
  currentSlot,
  isoWeekday,
  lessonAt,
  lessonsOfDay,
  loadLessons,
  mondayOf,
  parseYmd,
  slotCount,
  slotEnd,
  ymd,
} from "@/lib/schedule";
import { INTL_LOCALE, type TFunction } from "@/i18n";
import { getLocale, getT } from "@/i18n/server";
import { cn } from "@/lib/utils";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Dars jadvali") };
}

type View = "week" | "day" | "month";
const DAY = 86_400_000;
const CARD = "min-w-0 rounded-[18px] border bg-card p-5";

const KIND: Record<LessonKind, { box: string; label: string }> = KIND_STYLE;

function dayMonth(d: Date, t: TFunction, locale: string) {
  const m = t(`months.${d.getMonth()}`);
  return locale === "en" ? `${m} ${d.getDate()}` : `${d.getDate()} ${m}`;
}

export default async function Page({ searchParams }: { searchParams: Promise<{ d?: string; v?: string }> }) {
  const user = await requireRole("CADET");
  const t = await getT();
  const locale = await getLocale();
  const intl = INTL_LOCALE[locale];
  const sp = await searchParams;
  const view: View = sp.v === "day" || sp.v === "month" ? sp.v : "week";
  const anchor = parseYmd(sp.d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const todayKey = ymd(today);
  const nowSlot = currentSlot(now);

  const href = (d: Date, v: View = view) => `/cadet/schedule?v=${v}&d=${ymd(d)}`;

  // Ko'rinish oralig'i
  let from: Date, to: Date, prev: Date, next: Date, rangeLabel: string;
  if (view === "day") {
    from = to = anchor;
    prev = addDays(anchor, -1);
    next = addDays(anchor, 1);
    rangeLabel = `${anchor.toLocaleDateString(intl, { weekday: "short" })}, ${dayMonth(anchor, t, locale)}`;
  } else if (view === "month") {
    const first = new Date(anchor.getFullYear(), anchor.getMonth(), 1);
    from = mondayOf(first);
    to = addDays(from, 41);
    prev = new Date(first.getFullYear(), first.getMonth() - 1, 1);
    next = new Date(first.getFullYear(), first.getMonth() + 1, 1);
    const m = t(`months.${first.getMonth()}`);
    rangeLabel = `${m.charAt(0).toUpperCase()}${m.slice(1)} ${first.getFullYear()}`;
  } else {
    from = mondayOf(anchor);
    to = addDays(from, 5);
    prev = addDays(from, -7);
    next = addDays(from, 7);
    rangeLabel =
      from.getMonth() === to.getMonth()
        ? locale === "en"
          ? `${t(`months.${from.getMonth()}`)} ${from.getDate()} – ${to.getDate()}`
          : `${from.getDate()} – ${dayMonth(to, t, locale)}`
        : `${dayMonth(from, t, locale)} – ${dayMonth(to, t, locale)}`;
  }

  const groupId = user.groupId;
  const course = user.group ? courseOf(user.group.name, now) : null;
  const [set, controls, changes] = await Promise.all([
    groupId ? loadLessons(groupId, from, to) : null,
    db.controlEvent.findMany({
      where: { subject: { structureId: user.structureId }, date: { gte: new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) } },
      orderBy: { date: "asc" },
      take: 4,
      include: { subject: { select: { name: true } } },
    }),
    groupId
      ? db.lesson.findMany({
          where: { groupId, isChanged: true, date: { gte: new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) } },
          orderBy: [{ date: "asc" }, { slot: "asc" }],
          take: 5,
        })
      : [],
  ]);

  const slots = set ? slotCount(set) : 4;
  const hasLessons = !!set && (set.weekly.length > 0 || set.overrides.size > 0);
  const days = Array.from({ length: 6 }, (_, i) => addDays(from, i));
  const controlKeys = new Set(controls.map((c) => c.date.toISOString().slice(0, 10)));

  const views: { v: View; label: string }[] = [
    { v: "week", label: t("Hafta") },
    { v: "day", label: t("Kun") },
    { v: "month", label: t("Oy") },
  ];
  const isCurrentRange =
    view === "day" ? ymd(anchor) === todayKey : view === "week" ? ymd(from) === ymd(mondayOf(today)) : anchor.getMonth() === today.getMonth() && anchor.getFullYear() === today.getFullYear();

  return (
    <div className="flex flex-col gap-[18px]">
      {/* ───── Sarlavha va boshqaruv ───── */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold tracking-tight text-primary">{t("Dars jadvali")}</h1>
          <p className="mt-1 text-[14.5px] text-muted-foreground">
            {user.group
              ? [
                  t("{name} guruhi", { name: user.group.name }),
                  course && t("{c}-kurs, {s}-semestr", { c: course.course, s: course.semester }),
                ]
                  .filter(Boolean)
                  .join(" · ")
              : t("Haftalik mashg'ulotlar va nazoratlar")}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex gap-0.5 rounded-xl bg-[#e9edf5] p-[3px]">
            {views.map((x) => (
              <Link
                key={x.v}
                href={href(anchor, x.v)}
                aria-current={view === x.v ? "page" : undefined}
                className={cn(
                  "rounded-[9px] px-3.5 py-2 text-[13.5px] font-semibold text-[#55607a] transition",
                  view === x.v ? "bg-white text-primary shadow-[0_1px_2px_rgba(20,35,74,.08)]" : "hover:text-primary",
                )}
              >
                {x.label}
              </Link>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <Link href={href(prev)} aria-label={t("Oldingi")} className="grid size-[34px] place-items-center rounded-[9px] border border-[#d5dbe7] bg-white text-primary hover:bg-[#f5f7fb]">
              <ChevronLeft className="size-4" />
            </Link>
            <b className="min-w-[150px] text-center text-sm">{rangeLabel}</b>
            <Link href={href(next)} aria-label={t("Keyingi")} className="grid size-[34px] place-items-center rounded-[9px] border border-[#d5dbe7] bg-white text-primary hover:bg-[#f5f7fb]">
              <ChevronRight className="size-4" />
            </Link>
          </div>
          {!isCurrentRange && (
            <Link href={href(today)} className="inline-flex h-[34px] items-center rounded-[9px] bg-primary px-3 text-[13px] font-semibold text-primary-foreground">
              {t("Bugun")}
            </Link>
          )}
        </div>
      </div>

      <div className="grid gap-[18px] xl:grid-cols-[minmax(0,1fr)_300px]">
        {/* ───── Asosiy jadval ───── */}
        <section className={cn(CARD, "overflow-x-auto")}>
          {!user.groupId ? (
            <Empty icon={CalendarX2} title={t("Sizga guruh biriktirilmagan")} text={t("Administrator sizni guruhga qo'shgach, jadval shu yerda ko'rinadi.")} />
          ) : !hasLessons && view !== "month" ? (
            <Empty icon={CalendarDays} title={t("Jadval hali kiritilmagan")} text={t("O'quv bo'limi guruhingiz jadvalini kiritgach, darslar shu yerda ko'rinadi.")} />
          ) : view === "week" ? (
            <WeekGrid days={days} slots={slots} set={set!} todayKey={todayKey} nowSlot={nowSlot} t={t} intl={intl} dayHref={(d) => href(d, "day")} />
          ) : view === "day" ? (
            <DayList day={anchor} slots={slots} set={set!} isToday={ymd(anchor) === todayKey} nowSlot={nowSlot} t={t} />
          ) : (
            <MonthGrid from={from} month={anchor.getMonth()} set={set!} todayKey={todayKey} controlKeys={controlKeys} intl={intl} dayHref={(d) => href(d, "day")} />
          )}

          {user.groupId && (
            <div className="mt-3 flex flex-wrap gap-3.5 text-[12.5px] text-muted-foreground">
              {(["LECTURE", "PRACTICE", "SEMINAR"] as const).map((k) => (
                <span key={k} className="flex items-center gap-1.5">
                  <i className={cn("size-3 rounded border", KIND[k].box)} />
                  {t(KIND[k].label)}
                </span>
              ))}
              <span className="flex items-center gap-1.5">
                <i className="size-3 rounded bg-[#c2453d]" />
                {t("O'zgargan dars")}
              </span>
              {view === "month" && (
                <span className="flex items-center gap-1.5">
                  <i className="size-3 rounded bg-gold" />
                  {t("Nazorat")}
                </span>
              )}
            </div>
          )}
        </section>

        {/* ───── Yon panel ───── */}
        <div className="flex flex-col gap-[18px]">
          <section className={CARD}>
            <h2 className="mb-1 text-base font-bold">{t("Yaqin nazoratlar")}</h2>
            {controls.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted-foreground">{t("Yaqin nazoratlar belgilanmagan")}</p>
            ) : (
              controls.map((c, i) => {
                const left = Math.max(0, Math.ceil((c.date.getTime() - Date.now()) / DAY));
                return (
                  <div key={c.id} className="grid grid-cols-[56px_1fr_auto] items-center gap-3 border-t border-[#f0f2f7] py-3 first-of-type:border-t-0">
                    <div className="rounded-xl bg-[#eef2fa] py-1.5 text-center text-primary">
                      <b className="block text-xl leading-none">{String(c.date.getUTCDate()).padStart(2, "0")}</b>
                      <small className="text-[11px] font-bold uppercase">{c.date.toLocaleDateString(intl, { month: "short", timeZone: "UTC" }).replace(".", "")}</small>
                    </div>
                    <div className="min-w-0">
                      <b className="block text-sm">{t(CONTROL_LABEL[c.kind])} {t("nazorat")}</b>
                      <div className="truncate text-[13px] text-muted-foreground">{c.subject.name}</div>
                    </div>
                    <span className={cn("rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap", i === 0 ? "bg-[#fdf3e1] text-[#8a5a0c]" : "bg-[#f0f3f8] text-[#55607a]")}>
                      {t("{n} kun", { n: left })}
                    </span>
                  </div>
                );
              })
            )}
          </section>

          <section className={CARD}>
            <h2 className="mb-3.5 text-base font-bold">{t("O'zgarishlar")}</h2>
            {changes.length === 0 ? (
              <p className="text-sm text-muted-foreground">{t("Yaqin kunlarda jadvalda o'zgarish yo'q.")}</p>
            ) : (
              <div className="flex flex-col gap-2.5">
                {changes.map((l) => {
                  const d = new Date(l.date!.getUTCFullYear(), l.date!.getUTCMonth(), l.date!.getUTCDate());
                  return (
                    <Link key={l.id} href={href(d, "day")} className="flex gap-2.5 text-[13.5px] leading-snug hover:text-primary">
                      <i className={cn("mt-1.5 size-2 shrink-0 rounded-full", l.isCancelled ? "bg-[#c2453d]" : "bg-gold")} />
                      <span>
                        {l.isCancelled ? `${l.title} — ${t("bekor qilindi")}` : `${l.title}: ${l.note ?? t("o'zgardi")}`}
                        <small className="block text-xs text-muted-foreground">
                          {d.toLocaleDateString(intl, { weekday: "short" })}, {dayMonth(d, t, locale)} · {t("{n}-para", { n: l.slot })}
                          {l.isCancelled && l.note ? ` · ${l.note}` : ""}
                        </small>
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

/* ───────────────────────── Ko'rinishlar ───────────────────────── */

function LessonBox({ lesson, now, t }: { lesson: Lesson; now?: boolean; t: TFunction }) {
  if (lesson.isCancelled) {
    return (
      <div className="h-full min-h-[76px] rounded-[11px] border border-dashed border-[#f1b7b2] bg-[#fbecea]/60 px-2.5 py-2 text-[12.5px] leading-snug">
        <b className="mb-0.5 block text-[13px] text-muted-foreground line-through">{lesson.title}</b>
        {lesson.note && <span className="block text-foreground/70">{lesson.note}</span>}
        <span className="mt-1 inline-block rounded-md bg-[#c2453d] px-1.5 py-px text-[10px] font-bold text-white">{t("bekor qilindi")}</span>
      </div>
    );
  }
  return (
    <div
      className={cn(
        "relative h-full min-h-[76px] rounded-[11px] border px-2.5 py-2 text-[12.5px] leading-snug",
        KIND[lesson.kind].box,
        lesson.isChanged && "border-[#f1b7b2]",
        now && "outline-2 outline-gold",
      )}
    >
      <b className="mb-0.5 block text-[13px]">{lesson.title}</b>
      <span className="text-foreground/75">
        {[lesson.room, now ? t("hozir") : t(KIND[lesson.kind].label).toLowerCase()].filter(Boolean).join(" · ")}
      </span>
      {lesson.isChanged && (
        <span className="mt-1 block">
          {lesson.note && <span className="block text-foreground/75">{lesson.note}</span>}
          <span className="mt-1 inline-block rounded-md bg-[#c2453d] px-1.5 py-px text-[10px] font-bold text-white">{t("o'zgardi")}</span>
        </span>
      )}
    </div>
  );
}

function WeekGrid({
  days,
  slots,
  set,
  todayKey,
  nowSlot,
  t,
  intl,
  dayHref,
}: {
  days: Date[];
  slots: number;
  set: NonNullable<Awaited<ReturnType<typeof loadLessons>>>;
  todayKey: string;
  nowSlot: number | null;
  t: TFunction;
  intl: string;
  dayHref: (d: Date) => string;
}) {
  return (
    <table className="w-full min-w-[760px] table-fixed border-separate border-spacing-1.5">
      <thead>
        <tr>
          <th className="w-16" />
          {days.map((d) => {
            const isToday = ymd(d) === todayKey;
            return (
              <th key={ymd(d)} className="px-1.5 py-1 text-left">
                <Link href={dayHref(d)} className={cn("block rounded-lg px-1.5 py-1 hover:bg-[#f5f7fb]", isToday && "bg-[#eef2fa]")}>
                  <span className={cn("block text-[12.5px] font-bold capitalize", isToday ? "text-primary" : "text-muted-foreground")}>
                    {d.toLocaleDateString(intl, { weekday: "short" })}
                  </span>
                  <small className="block text-[11.5px] font-medium text-muted-foreground">
                    {d.getDate()}-{d.toLocaleDateString(intl, { month: "short" }).replace(".", "")}
                    {isToday && ` · ${t("bugun")}`}
                  </small>
                </Link>
              </th>
            );
          })}
        </tr>
      </thead>
      <tbody>
        {SLOTS.slice(0, slots).map((s) => (
          <tr key={s.n}>
            <td className="w-16 pt-2.5 align-top text-[12.5px] font-bold text-primary">
              {s.start}
              <small className="block font-medium text-muted-foreground">{t("{n}-para", { n: s.n })}</small>
            </td>
            {days.map((d) => {
              const l = lessonAt(set, d, s.n);
              const now = ymd(d) === todayKey && nowSlot === s.n;
              return (
                <td key={ymd(d)} className="align-top">
                  {l ? (
                    <LessonBox lesson={l} now={now} t={t} />
                  ) : (
                    <div className="min-h-[76px] rounded-[11px] border border-dashed border-[#d5dbe7] px-2.5 py-2 text-[12.5px] text-[#9aa4b8]">
                      {t("Dars yo'q")}
                    </div>
                  )}
                </td>
              );
            })}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function DayList({
  day,
  slots,
  set,
  isToday,
  nowSlot,
  t,
}: {
  day: Date;
  slots: number;
  set: NonNullable<Awaited<ReturnType<typeof loadLessons>>>;
  isToday: boolean;
  nowSlot: number | null;
  t: TFunction;
}) {
  if (isoWeekday(day) === 7) {
    return <Empty icon={CalendarDays} title={t("Yakshanba — dam olish kuni")} text={t("Bu kunda dars yo'q.")} />;
  }
  const list = lessonsOfDay(set, day, slots);
  return (
    <div className="flex flex-col gap-2.5">
      {list.length === 0 && <Empty icon={CalendarDays} title={t("Bu kunda dars yo'q.")} text="" />}
      {SLOTS.slice(0, slots).map((s) => {
        const l = list.find((x) => x.slot === s.n)?.lesson;
        const now = isToday && nowSlot === s.n;
        return (
          <div key={s.n} className="grid grid-cols-[92px_1fr] items-stretch gap-3">
            <div className={cn("rounded-xl px-3 py-2.5", now ? "bg-primary text-white" : "bg-[#f5f7fb]")}>
              <b className="block text-[15px] tabular-nums">{s.start}</b>
              <small className={cn("flex items-center gap-1 text-xs", now ? "text-gold" : "text-muted-foreground")}>
                <Clock className="size-3" />
                {slotEnd(s.start)}
              </small>
              <small className={cn("text-[11px] font-semibold", now ? "text-white/70" : "text-muted-foreground")}>{t("{n}-para", { n: s.n })}</small>
            </div>
            {l ? (
              <div
                className={cn(
                  "flex flex-col justify-center rounded-xl border px-4 py-3",
                  l.isCancelled ? "border-dashed border-[#f1b7b2] bg-[#fbecea]/60" : KIND[l.kind].box,
                  l.isChanged && !l.isCancelled && "border-[#f1b7b2]",
                  now && !l.isCancelled && "outline-2 outline-gold",
                )}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <b className={cn("text-[15px]", l.isCancelled && "text-muted-foreground line-through")}>{l.title}</b>
                  <span className="rounded-full bg-white/70 px-2 py-0.5 text-[11px] font-semibold text-[#55607a]">{t(KIND[l.kind].label)}</span>
                  {now && !l.isCancelled && <span className="rounded-full bg-gold px-2 py-0.5 text-[11px] font-bold text-primary">{t("hozir")}</span>}
                  {l.isCancelled ? (
                    <span className="rounded-md bg-[#c2453d] px-1.5 py-px text-[10px] font-bold text-white">{t("bekor qilindi")}</span>
                  ) : (
                    l.isChanged && <span className="rounded-md bg-[#c2453d] px-1.5 py-px text-[10px] font-bold text-white">{t("o'zgardi")}</span>
                  )}
                </div>
                {(l.room || l.note) && (
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px] text-foreground/75">
                    {l.room && (
                      <span className="inline-flex items-center gap-1">
                        <DoorOpen className="size-3.5" />
                        {l.room}
                      </span>
                    )}
                    {l.note && <span>{l.note}</span>}
                  </p>
                )}
              </div>
            ) : (
              <div className="flex items-center rounded-xl border border-dashed border-[#d5dbe7] px-4 text-[13px] text-[#9aa4b8]">{t("Dars yo'q")}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}

function MonthGrid({
  from,
  month,
  set,
  todayKey,
  controlKeys,
  intl,
  dayHref,
}: {
  from: Date;
  month: number;
  set: NonNullable<Awaited<ReturnType<typeof loadLessons>>>;
  todayKey: string;
  controlKeys: Set<string>;
  intl: string;
  dayHref: (d: Date) => string;
}) {
  const cells = Array.from({ length: 42 }, (_, i) => addDays(from, i));
  const slots = slotCount(set);
  return (
    <div className="min-w-[640px]">
      <div className="mb-1.5 grid grid-cols-7 gap-1.5">
        {cells.slice(0, 7).map((d) => (
          <span key={ymd(d)} className="px-2 text-[12.5px] font-bold text-muted-foreground capitalize">
            {d.toLocaleDateString(intl, { weekday: "short" })}
          </span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {cells.map((d) => {
          const key = ymd(d);
          const out = d.getMonth() !== month;
          const sunday = isoWeekday(d) === 7;
          const list = sunday ? [] : lessonsOfDay(set, d, slots);
          const changed = list.some((x) => x.lesson.isChanged);
          return (
            <Link
              key={key}
              href={dayHref(d)}
              className={cn(
                "flex min-h-[92px] flex-col gap-1 rounded-[11px] border p-2 transition hover:border-primary/30 hover:shadow-sm",
                out ? "border-transparent bg-[#f7f8fb] opacity-55" : "bg-white",
                key === todayKey && "border-primary ring-1 ring-primary",
              )}
            >
              <span className="flex items-center justify-between">
                <b className={cn("text-[13px]", key === todayKey ? "text-primary" : sunday ? "text-[#c2453d]" : "")}>{d.getDate()}</b>
                <span className="flex gap-1">
                  {changed && <i className="size-2 rounded-full bg-[#c2453d]" />}
                  {controlKeys.has(key) && <i className="size-2 rounded-full bg-gold" />}
                </span>
              </span>
              {list.slice(0, 3).map(({ slot, lesson }) => (
                <span
                  key={slot}
                  className={cn(
                    "truncate rounded-md border px-1.5 py-0.5 text-[11px] font-medium",
                    lesson.isCancelled ? "border-dashed border-[#f1b7b2] text-muted-foreground line-through" : KIND[lesson.kind].box,
                  )}
                >
                  {lesson.title}
                </span>
              ))}
              {list.length > 3 && <span className="text-[11px] text-muted-foreground">+{list.length - 3}</span>}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

function Empty({ icon: Icon, title, text }: { icon: typeof CalendarDays; title: string; text: string }) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-primary text-gold">
        <Icon className="size-7" />
      </span>
      <h2 className="mt-4 text-lg font-semibold">{title}</h2>
      {text && <p className="mt-1 max-w-md text-sm text-muted-foreground">{text}</p>}
    </div>
  );
}
