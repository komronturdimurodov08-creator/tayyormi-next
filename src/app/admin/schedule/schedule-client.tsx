"use client";

import { useActionState, useEffect, useMemo, useState, useTransition } from "react";
import { AlertCircle, CalendarPlus, Copy, Loader2, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useT } from "@/i18n/client";
import { KIND_STYLE, LESSON_KINDS, SLOTS, WEEKDAYS, slotEnd, type LessonKindKey } from "@/lib/schedule-shared";
import { cn } from "@/lib/utils";
import type { ActionResult } from "../actions";
import { copyScheduleAction, deleteLessonAction, saveChangeAction, saveLessonAction } from "./actions";

export type WeeklyLesson = {
  id: string;
  weekday: number;
  slot: number;
  title: string;
  kind: LessonKindKey;
  room: string;
  subjectId: string;
};
type Subject = { id: string; name: string };
type ChangeRow = {
  id: string;
  date: string;
  dateLabel: string;
  slot: number;
  title: string;
  kind: LessonKindKey;
  room: string;
  note: string;
  isCancelled: boolean;
};

const SELECT =
  "h-9 w-full rounded-md border border-input bg-transparent px-2.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50";

/* ───────────────────────── Haftalik muharrir ───────────────────────── */

export function WeekEditor({
  groupId,
  lessons,
  subjects,
  titles,
}: {
  groupId: string;
  lessons: WeeklyLesson[];
  subjects: Subject[];
  titles: string[];
}) {
  const t = useT();
  const [editing, setEditing] = useState<{ weekday: number; slot: number; lesson?: WeeklyLesson } | null>(null);
  const at = (d: number, s: number) => lessons.find((l) => l.weekday === d && l.slot === s);

  return (
    <>
      <table className="w-full min-w-[760px] table-fixed border-separate border-spacing-1.5">
        <thead>
          <tr>
            <th className="w-16" />
            {WEEKDAYS.map((d) => (
              <th key={d.n} className="px-1.5 py-1 text-left text-[12.5px] font-bold text-muted-foreground">
                {t(d.label)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {SLOTS.map((s) => (
            <tr key={s.n}>
              <td className="w-16 pt-2.5 align-top text-[12.5px] font-bold text-primary">
                {s.start}
                <small className="block font-medium text-muted-foreground">{t("{n}-para", { n: s.n })}</small>
              </td>
              {WEEKDAYS.map((d) => {
                const l = at(d.n, s.n);
                return (
                  <td key={d.n} className="align-top">
                    {l ? (
                      <button
                        type="button"
                        onClick={() => setEditing({ weekday: d.n, slot: s.n, lesson: l })}
                        className={cn(
                          "block h-full min-h-[76px] w-full rounded-[11px] border px-2.5 py-2 text-left text-[12.5px] leading-snug transition hover:shadow-md hover:ring-2 hover:ring-primary/20",
                          KIND_STYLE[l.kind].box,
                        )}
                      >
                        <b className="mb-0.5 block text-[13px]">{l.title}</b>
                        <span className="text-foreground/75">
                          {[l.room, t(KIND_STYLE[l.kind].label).toLowerCase()].filter(Boolean).join(" · ")}
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setEditing({ weekday: d.n, slot: s.n })}
                        aria-label={t("Dars qo'shish")}
                        className="group grid h-full min-h-[76px] w-full place-items-center rounded-[11px] border border-dashed border-[#d5dbe7] text-[#9aa4b8] transition hover:border-primary/40 hover:bg-[#f5f7fb] hover:text-primary"
                      >
                        <Plus className="size-4 opacity-50 transition group-hover:opacity-100" />
                      </button>
                    )}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-3 flex flex-wrap gap-3.5 text-[12.5px] text-muted-foreground">
        {LESSON_KINDS.map((k) => (
          <span key={k} className="flex items-center gap-1.5">
            <i className={cn("size-3 rounded border", KIND_STYLE[k].box)} />
            {t(KIND_STYLE[k].label)}
          </span>
        ))}
      </div>

      <Dialog open={!!editing} onOpenChange={(o) => !o && setEditing(null)}>
        <DialogContent className="sm:max-w-md">
          {editing && (
            <LessonForm
              key={`${editing.weekday}-${editing.slot}-${editing.lesson?.id ?? "new"}`}
              groupId={groupId}
              initial={editing}
              subjects={subjects}
              titles={titles}
              onDone={() => setEditing(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}

function LessonForm({
  groupId,
  initial,
  subjects,
  titles,
  onDone,
}: {
  groupId: string;
  initial: { weekday: number; slot: number; lesson?: WeeklyLesson };
  subjects: Subject[];
  titles: string[];
  onDone: () => void;
}) {
  const t = useT();
  const [state, action, pending] = useActionState<ActionResult, FormData>(saveLessonAction, { ok: false });
  const [deleting, startDelete] = useTransition();
  const l = initial.lesson;

  useEffect(() => {
    if (state.ok) {
      toast.success(l ? t("Dars yangilandi") : t("Dars qo'shildi"));
      onDone();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <>
      <DialogHeader>
        <DialogTitle>{l ? t("Darsni tahrirlash") : t("Dars qo'shish")}</DialogTitle>
        <DialogDescription>{t("Har hafta shu kun va parada takrorlanadi")}</DialogDescription>
      </DialogHeader>
      <form action={action} className="space-y-4">
        {state.error && (
          <p role="alert" className="flex items-center gap-2 text-sm text-destructive">
            <AlertCircle className="size-4" /> {state.error}
          </p>
        )}
        <input type="hidden" name="groupId" value={groupId} />
        {l && <input type="hidden" name="id" value={l.id} />}

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="weekday">{t("Kun")}</Label>
            <select id="weekday" name="weekday" defaultValue={initial.weekday} className={SELECT}>
              {WEEKDAYS.map((d) => (
                <option key={d.n} value={d.n}>
                  {t(d.label)}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-2">
            <Label htmlFor="slot">{t("Para")}</Label>
            <select id="slot" name="slot" defaultValue={initial.slot} className={SELECT}>
              {SLOTS.map((s) => (
                <option key={s.n} value={s.n}>
                  {t("{n}-para", { n: s.n })} · {s.start}–{slotEnd(s.start)}
                </option>
              ))}
            </select>
          </div>
        </div>

        <LessonFields subjects={subjects} titles={titles} initial={l} />

        <DialogFooter className="gap-2 sm:justify-between">
          {l ? (
            <Button
              type="button"
              variant="ghost"
              className="text-destructive hover:text-destructive"
              disabled={deleting || pending}
              onClick={() =>
                startDelete(async () => {
                  const res = await deleteLessonAction(l.id);
                  if (res.ok) {
                    toast.success(t("Dars o'chirildi"));
                    onDone();
                  } else toast.error(res.error ?? t("Xatolik"));
                })
              }
            >
              {deleting ? <Loader2 className="animate-spin" /> : <Trash2 />} {t("O'chirish")}
            </Button>
          ) : (
            <span />
          )}
          <Button type="submit" disabled={pending || deleting}>
            {pending && <Loader2 className="animate-spin" />} {t("Saqlash")}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}

/** Nomi, turi, fan va xona — dars va o'zgarish formalari uchun umumiy. */
function LessonFields({
  subjects,
  titles,
  initial,
}: {
  subjects: Subject[];
  titles: string[];
  initial?: { title: string; kind: LessonKindKey; room: string; subjectId: string };
}) {
  const t = useT();
  const [kind, setKind] = useState<LessonKindKey>(initial?.kind ?? "LECTURE");

  return (
    <>
      <div className="space-y-2">
        <Label htmlFor="title">{t("Dars nomi")}</Label>
        <Input id="title" name="title" list="lesson-titles" required defaultValue={initial?.title} placeholder={t("Masalan: Bojxona huquqi")} />
        <datalist id="lesson-titles">
          {titles.map((x) => (
            <option key={x} value={x} />
          ))}
        </datalist>
      </div>

      <fieldset className="space-y-2">
        <legend className="mb-2 text-sm font-medium">{t("Dars turi")}</legend>
        <input type="hidden" name="kind" value={kind} />
        <div className="grid grid-cols-4 gap-1.5">
          {LESSON_KINDS.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              aria-pressed={kind === k}
              className={cn(
                "rounded-lg border px-2 py-2 text-xs font-semibold transition",
                KIND_STYLE[k].box,
                kind === k ? "ring-2 ring-primary" : "opacity-70 hover:opacity-100",
              )}
            >
              {t(KIND_STYLE[k].label)}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          <Label htmlFor="room">{t("Xona")}</Label>
          <Input id="room" name="room" defaultValue={initial?.room} placeholder="305" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="subjectId">{t("Fan (ixtiyoriy)")}</Label>
          <select id="subjectId" name="subjectId" defaultValue={initial?.subjectId || "none"} className={SELECT}>
            <option value="none">—</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
      </div>
    </>
  );
}

/* ───────────────────────── Bir martalik o'zgarish ───────────────────────── */

function todayYmd() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export function ChangeDialog({
  groupId,
  lessons,
  subjects,
  titles,
}: {
  groupId: string;
  lessons: WeeklyLesson[];
  subjects: Subject[];
  titles: string[];
}) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <CalendarPlus /> {t("O'zgarish kiritish")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        {open && <ChangeForm groupId={groupId} lessons={lessons} subjects={subjects} titles={titles} onDone={() => setOpen(false)} />}
      </DialogContent>
    </Dialog>
  );
}

function ChangeForm({
  groupId,
  lessons,
  subjects,
  titles,
  onDone,
}: {
  groupId: string;
  lessons: WeeklyLesson[];
  subjects: Subject[];
  titles: string[];
  onDone: () => void;
}) {
  const t = useT();
  const [state, action, pending] = useActionState<ActionResult, FormData>(saveChangeAction, { ok: false });
  const [date, setDate] = useState(todayYmd());
  const [slot, setSlot] = useState(1);
  const [cancelled, setCancelled] = useState(false);

  useEffect(() => {
    if (state.ok) {
      toast.success(t("O'zgarish saqlandi"));
      onDone();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  // Tanlangan sana va paradagi haftalik dars — maydonlarni oldindan to'ldirish uchun
  const weekday = useMemo(() => {
    const [y, m, d] = date.split("-").map(Number);
    if (!y || !m || !d) return 0;
    return ((new Date(y, m - 1, d).getDay() + 6) % 7) + 1;
  }, [date]);
  const base = lessons.find((l) => l.weekday === weekday && l.slot === slot);

  return (
    <>
      <DialogHeader>
        <DialogTitle>{t("Bir martalik o'zgarish")}</DialogTitle>
        <DialogDescription>{t("Faqat tanlangan sanada amal qiladi. Kursantlar jadvalida «o'zgardi» belgisi bilan chiqadi.")}</DialogDescription>
      </DialogHeader>
      <form action={action} className="space-y-4">
        {state.error && (
          <p role="alert" className="flex items-center gap-2 text-sm text-destructive">
            <AlertCircle className="size-4" /> {state.error}
          </p>
        )}
        <input type="hidden" name="groupId" value={groupId} />

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-2">
            <Label htmlFor="date">{t("Sana")}</Label>
            <Input id="date" name="date" type="date" required min={todayYmd()} value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="cslot">{t("Para")}</Label>
            <select id="cslot" name="slot" value={slot} onChange={(e) => setSlot(Number(e.target.value))} className={SELECT}>
              {SLOTS.map((s) => (
                <option key={s.n} value={s.n}>
                  {t("{n}-para", { n: s.n })} · {s.start}
                </option>
              ))}
            </select>
          </div>
        </div>

        <p className={cn("rounded-lg px-3 py-2 text-xs", weekday === 7 ? "bg-destructive/10 text-destructive" : "bg-muted text-muted-foreground")}>
          {weekday === 7
            ? t("Yakshanba — dam olish kuni")
            : base
              ? t("Jadval bo'yicha: {title}", { title: `${base.title}${base.room ? ` · ${base.room}` : ""}` })
              : t("Jadval bo'yicha bu vaqtda dars yo'q — yangi dars qo'shiladi")}
        </p>

        <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-[#f1b7b2] bg-[#fbecea]/60 px-3 py-2.5 text-sm font-medium">
          <input type="checkbox" name="cancelled" checked={cancelled} onChange={(e) => setCancelled(e.target.checked)} className="size-4 accent-[#c2453d]" />
          {t("Dars bekor qilinadi")}
        </label>

        <LessonFields
          key={base?.id ?? `none-${weekday}-${slot}`}
          subjects={subjects}
          titles={titles}
          initial={base ? { title: base.title, kind: base.kind, room: base.room, subjectId: base.subjectId } : undefined}
        />

        <div className="space-y-2">
          <Label htmlFor="note">{t("Izoh")}</Label>
          <Input
            id="note"
            name="note"
            maxLength={160}
            placeholder={cancelled ? t("Masalan: o'qituvchi xizmat safarida") : t("Masalan: 305-xonaga ko'chirildi")}
          />
        </div>

        <DialogFooter>
          <Button type="submit" disabled={pending || weekday === 7}>
            {pending && <Loader2 className="animate-spin" />} {t("Saqlash")}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}

export function ChangesList({ rows }: { rows: ChangeRow[] }) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  if (!rows.length) {
    return <p className="rounded-xl border border-dashed px-4 py-8 text-center text-sm text-muted-foreground">{t("Yaqin kunlarda o'zgarish yo'q")}</p>;
  }
  return (
    <ul className="divide-y divide-[#f0f2f7]">
      {rows.map((r) => (
        <li key={r.id} className="flex items-start gap-3 py-3">
          <i className={cn("mt-1.5 size-2 shrink-0 rounded-full", r.isCancelled ? "bg-[#c2453d]" : "bg-gold")} />
          <div className="min-w-0 flex-1 text-[13.5px] leading-snug">
            <p className="font-semibold">
              <span className={cn(r.isCancelled && "line-through text-muted-foreground")}>{r.title}</span>
              {r.isCancelled && <span className="ml-1.5 rounded-md bg-[#c2453d] px-1.5 py-px text-[10px] font-bold text-white">{t("bekor qilindi")}</span>}
            </p>
            {(r.note || r.room) && <p className="text-foreground/75">{[r.room, r.note].filter(Boolean).join(" · ")}</p>}
            <p className="text-xs text-muted-foreground">
              {r.dateLabel} · {t("{n}-para", { n: r.slot })}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("O'chirish")}
            disabled={pending}
            onClick={() =>
              startTransition(async () => {
                const res = await deleteLessonAction(r.id);
                if (res.ok) toast.success(t("O'zgarish bekor qilindi"));
                else toast.error(res.error ?? t("Xatolik"));
              })
            }
          >
            <Trash2 className="text-muted-foreground" />
          </Button>
        </li>
      ))}
    </ul>
  );
}

/* ───────────────────────── Nusxalash ───────────────────────── */

export function CopyScheduleDialog({ groupId, groupName, sources }: { groupId: string; groupName: string; sources: Subject[] }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [from, setFrom] = useState(sources[0]?.id ?? "");
  const [pending, startTransition] = useTransition();
  if (!sources.length) return null;

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <Copy /> {t("Nusxalash")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t("Jadvalni nusxalash")}</DialogTitle>
          <DialogDescription>{t("«{name}» guruhining haftalik jadvali tanlangan guruh jadvali bilan almashtiriladi.", { name: groupName })}</DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="from">{t("Qaysi guruhdan")}</Label>
          <select id="from" value={from} onChange={(e) => setFrom(e.target.value)} className={SELECT}>
            {sources.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>
        <DialogFooter>
          <Button
            disabled={pending || !from}
            onClick={() =>
              startTransition(async () => {
                const res = await copyScheduleAction(from, groupId);
                if (res.ok) {
                  toast.success(t("Jadval nusxalandi"));
                  setOpen(false);
                } else toast.error(res.error ?? t("Xatolik"));
              })
            }
          >
            {pending && <Loader2 className="animate-spin" />} {t("Nusxalash")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
