"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  Check,
  FileText,
  Loader2,
  Pencil,
  Plus,
  Scale,
  Trash2,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";
import {
  createSubjectAction,
  createTopicAction,
  deleteSubjectAction,
  deleteTopicAction,
  moveTopicAction,
  renameSubjectAction,
  saveControlDatesAction,
  updateTopicAction,
  type Result,
} from "./actions";

const KINDS = [
  { value: "ORALIQ_1", label: "1-oraliq" },
  { value: "ORALIQ_2", label: "2-oraliq" },
  { value: "YAKUNIY", label: "Yakuniy" },
] as const;

const KIND_TONE: Record<string, string> = {
  ORALIQ_1: "bg-primary/10 text-primary",
  ORALIQ_2: "bg-gold/20 text-gold-foreground",
  YAKUNIY: "bg-destructive/10 text-destructive",
};

function ErrorLine({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <p role="alert" className="flex items-center gap-2 text-sm text-destructive">
      <AlertCircle className="size-4 shrink-0" /> {text}
    </p>
  );
}

/** Natija toast'ini ko'rsatuvchi umumiy yordamchi. */
function useRun() {
  const t = useT();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<Result>, ok?: string) =>
    start(async () => {
      const r = await fn();
      if (!r.ok) toast.error(r.error ?? t("Xatolik"));
      else if (ok) toast.success(ok);
    });
  return { pending, run };
}

// ───────────── Fan yaratish ─────────────

export function CreateSubjectDialog() {
  const t = useT();
  const [state, action, pending] = useActionState<Result, FormData>(createSubjectAction, { ok: false });
  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button>
          <Plus /> {t("Fan qo'shish")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("Yangi fan")}</DialogTitle>
          <DialogDescription>{t("Masalan: Bojxona huquqi")}</DialogDescription>
        </DialogHeader>
        <form action={action} className="space-y-4">
          <ErrorLine text={state.error} />
          <div className="space-y-2">
            <Label htmlFor="name">{t("Fan nomi")}</Label>
            <Input id="name" name="name" required autoFocus />
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="animate-spin" />} {t("Yaratish")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ───────────── Fan sarlavhasi (nomini o'zgartirish, o'chirish) ─────────────

export function SubjectTitle({ id, name }: { id: string; name: string }) {
  const t = useT();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(name);
  const { pending, run } = useRun();

  if (!editing) {
    return (
      <div className="flex items-center gap-2">
        <h1 className="text-2xl font-bold text-primary sm:text-3xl">{name}</h1>
        <Button variant="ghost" size="icon" aria-label={t("Nomini o'zgartirish")} onClick={() => setEditing(true)}>
          <Pencil className="text-muted-foreground" />
        </Button>
      </div>
    );
  }
  return (
    <form
      className="flex max-w-xl items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        run(async () => {
          const r = await renameSubjectAction(id, value);
          if (r.ok) setEditing(false);
          return r;
        });
      }}
    >
      <Input value={value} onChange={(e) => setValue(e.target.value)} autoFocus className="h-11 text-lg font-semibold" />
      <Button type="submit" size="icon" disabled={pending} aria-label={t("Saqlash")}>
        {pending ? <Loader2 className="animate-spin" /> : <Check />}
      </Button>
      <Button type="button" variant="ghost" size="icon" onClick={() => (setEditing(false), setValue(name))} aria-label={t("Bekor qilish")}>
        <X />
      </Button>
    </form>
  );
}

export function DeleteSubjectButton({ id, name }: { id: string; name: string }) {
  const t = useT();
  const { pending, run } = useRun();
  return (
    <Button
      variant="outline"
      className="text-destructive"
      disabled={pending}
      onClick={() => {
        if (confirm(t("«{name}» fani va uning barcha mavzulari, materiallari o'chirilsinmi? Bu amalni qaytarib bo'lmaydi.", { name }))) {
          run(() => deleteSubjectAction(id));
        }
      }}
    >
      <Trash2 /> {t("Fanni o'chirish")}
    </Button>
  );
}

// ───────────── Nazorat sanalari ─────────────

export function ControlDatesForm({ subjectId, dates }: { subjectId: string; dates: Record<string, string> }) {
  const t = useT();
  const [state, action, pending] = useActionState<Result, FormData>(saveControlDatesAction, { ok: false });
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (state.ok) toast.success(t("Nazorat sanalari saqlandi"));
  }, [state, t]);

  return (
    <form action={action} className="space-y-4">
      <input type="hidden" name="subjectId" value={subjectId} />
      <div className="grid gap-3 sm:grid-cols-3">
        {KINDS.map((k) => (
          <div key={k.value} className="space-y-1.5">
            <Label htmlFor={k.value} className="text-xs text-muted-foreground">
              {t(k.label)}
            </Label>
            <Input id={k.value} name={k.value} type="date" defaultValue={dates[k.value] ?? ""} />
          </div>
        ))}
      </div>
      <ErrorLine text={state.error} />
      <Button type="submit" variant="secondary" disabled={pending}>
        {pending && <Loader2 className="animate-spin" />} {t("Sanalarni saqlash")}
      </Button>
    </form>
  );
}

// ───────────── Mavzular ro'yxati ─────────────

type TopicRow = {
  id: string;
  order: number;
  title: string;
  controlKind: string;
  materials: number;
  articles: number;
};

export function TopicList({ topics }: { topics: TopicRow[] }) {
  const t = useT();
  if (topics.length === 0) {
    return <p className="px-4 py-10 text-center text-sm text-muted-foreground">{t("Hali mavzu yo'q. Pastdan qo'shing.")}</p>;
  }
  return (
    <ol className="divide-y">
      {topics.map((tp, i) => (
        <TopicItem key={tp.id} topic={tp} index={i} isFirst={i === 0} isLast={i === topics.length - 1} />
      ))}
    </ol>
  );
}

function TopicItem({ topic, index, isFirst, isLast }: { topic: TopicRow; index: number; isFirst: boolean; isLast: boolean }) {
  const t = useT();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(topic.title);
  const { pending, run } = useRun();

  return (
    <li className={cn("flex flex-col gap-3 px-4 py-3 sm:flex-row sm:items-center", pending && "opacity-60")}>
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-muted text-sm font-semibold tabular-nums">
          {index + 1}
        </span>
        {editing ? (
          <form
            className="flex flex-1 items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              run(async () => {
                const r = await updateTopicAction(topic.id, { title });
                if (r.ok) setEditing(false);
                return r;
              });
            }}
          >
            <Input value={title} onChange={(e) => setTitle(e.target.value)} autoFocus />
            <Button type="submit" size="icon" aria-label={t("Saqlash")}>
              <Check />
            </Button>
            <Button type="button" size="icon" variant="ghost" aria-label={t("Bekor qilish")} onClick={() => (setEditing(false), setTitle(topic.title))}>
              <X />
            </Button>
          </form>
        ) : (
          <div className="min-w-0">
            <p className="font-medium">{topic.title}</p>
            <p className="mt-0.5 flex gap-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <FileText className="size-3.5" /> {t("{n} material", { n: topic.materials })}
              </span>
              <span className="inline-flex items-center gap-1">
                <Scale className="size-3.5" /> {t("{n} modda", { n: topic.articles })}
              </span>
            </p>
          </div>
        )}
      </div>

      <div className="flex items-center gap-1 pl-11 sm:pl-0">
        <Select value={topic.controlKind} onValueChange={(v) => run(() => updateTopicAction(topic.id, { controlKind: v }))}>
          <SelectTrigger size="sm" className={cn("w-32 border-0 font-medium", KIND_TONE[topic.controlKind])}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {KINDS.map((k) => (
              <SelectItem key={k.value} value={k.value}>
                {t(k.label)}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button variant="ghost" size="icon" aria-label={t("Yuqoriga")} disabled={isFirst || pending} onClick={() => run(() => moveTopicAction(topic.id, "up"))}>
          <ArrowUp />
        </Button>
        <Button variant="ghost" size="icon" aria-label={t("Pastga")} disabled={isLast || pending} onClick={() => run(() => moveTopicAction(topic.id, "down"))}>
          <ArrowDown />
        </Button>
        <Button variant="ghost" size="icon" aria-label={t("Tahrirlash")} onClick={() => setEditing(true)}>
          <Pencil />
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t("O'chirish")}
          onClick={() => {
            if (confirm(t("«{name}» mavzusi va unga tegishli materiallar o'chirilsinmi?", { name: topic.title }))) {
              run(() => deleteTopicAction(topic.id), t("Mavzu o'chirildi"));
            }
          }}
        >
          <Trash2 className="text-destructive" />
        </Button>
      </div>
    </li>
  );
}

export function AddTopicForm({ subjectId }: { subjectId: string }) {
  const t = useT();
  const [state, action, pending] = useActionState<Result, FormData>(createTopicAction, { ok: false });
  const formRef = useRef<HTMLFormElement>(null);
  const [kind, setKind] = useState("ORALIQ_1");
  useEffect(() => {
    if (state.ok) formRef.current?.reset();
  }, [state]);

  return (
    <form ref={formRef} action={action} className="flex flex-col gap-2 border-t bg-muted/30 p-4 sm:flex-row">
      <input type="hidden" name="subjectId" value={subjectId} />
      <Input name="title" placeholder={t("Yangi mavzu nomi")} required className="flex-1 bg-card" aria-label={t("Mavzu nomi")} />
      <Select name="controlKind" value={kind} onValueChange={setKind}>
        <SelectTrigger className="w-full bg-card sm:w-36" aria-label={t("Nazorat")}>
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          {KINDS.map((k) => (
            <SelectItem key={k.value} value={k.value}>
              {t(k.label)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Button type="submit" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" /> : <Plus />} {t("Qo'shish")}
      </Button>
      {state.error && <ErrorLine text={state.error} />}
    </form>
  );
}
