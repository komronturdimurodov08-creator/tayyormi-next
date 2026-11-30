"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { AlertCircle, Loader2, Plus, Trash2, UserMinus, UserPlus, UsersRound } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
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
import { useT } from "@/i18n/client";
import { courseOf } from "@/lib/groups";
import {
  assignCadetsAction,
  createGroupAction,
  deleteGroupAction,
  removeFromGroupAction,
  type ActionResult,
} from "../actions";

type Cadet = { id: string; fullName: string; login: string; isBlocked?: boolean };

export function CreateGroupDialog() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [state, action, pending] = useActionState<ActionResult, FormData>(createGroupAction, { ok: false });

  useEffect(() => {
    if (state.ok) {
      setOpen(false);
      toast.success(t("Guruh yaratildi"));
    }
  }, [state, t]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus /> {t("Guruh yaratish")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t("Yangi guruh")}</DialogTitle>
          <DialogDescription>
            {t("Masalan: BI-225 — oxirgi 2 raqam o'qishga kirgan yil (25 = 2025). Kurs va semestr shundan avtomatik hisoblanadi.")}
          </DialogDescription>
        </DialogHeader>
        <form action={action} className="space-y-4" key={open ? "o" : "c"}>
          {state.error && (
            <p role="alert" className="flex items-center gap-2 text-sm text-destructive">
              <AlertCircle className="size-4" /> {state.error}
            </p>
          )}
          <div className="space-y-2">
            <Label htmlFor="name">{t("Guruh nomi")}</Label>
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

/** Guruh kartochkasi: a'zolar ro'yxati, kursant qo'shish va chiqarish. */
export function GroupCard({
  group,
  unassigned,
}: {
  group: { id: string; name: string; members: Cadet[] };
  unassigned: Cadet[];
}) {
  const t = useT();
  const [pending, startTransition] = useTransition();
  const course = courseOf(group.name);

  function run(fn: () => Promise<ActionResult>, ok: string) {
    startTransition(async () => {
      const res = await fn();
      if (res.ok) toast.success(ok);
      else toast.error(res.error ?? t("Xatolik"));
    });
  }

  return (
    <section className="flex flex-col rounded-xl border bg-card shadow-xs">
      <header className="flex items-center justify-between gap-3 border-b p-4">
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-lg bg-primary text-gold">
            <UsersRound className="size-5" />
          </span>
          <div>
            <h2 className="font-semibold">{group.name}</h2>
            <p className="text-xs text-muted-foreground">
              {t("{n} ta kursant", { n: group.members.length })}
              {course && ` · ${t("{c}-kurs, {s}-semestr", { c: course.course, s: course.semester })} · ${t("{y}-yil qabuli", { y: course.year })}`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-1">
          <AssignDialog groupId={group.id} groupName={group.name} candidates={unassigned} />
          <Button
            variant="ghost"
            size="icon"
            aria-label={t("Guruhni o'chirish")}
            disabled={pending}
            onClick={() => {
              if (confirm(t("«{name}» guruhi o'chirilsinmi? Kursantlar o'chirilmaydi, faqat guruhsiz qoladi.", { name: group.name }))) {
                run(() => deleteGroupAction(group.id), t("Guruh o'chirildi"));
              }
            }}
          >
            <Trash2 className="text-muted-foreground" />
          </Button>
        </div>
      </header>

      {group.members.length === 0 ? (
        <p className="p-6 text-center text-sm text-muted-foreground">{t("Guruhda hali kursant yo'q")}</p>
      ) : (
        <ul className="divide-y">
          {group.members.map((m) => (
            <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium">
                  {m.fullName}
                  {m.isBlocked && <span className="ml-2 text-xs text-destructive">{t("bloklangan")}</span>}
                </p>
                <p className="font-mono text-xs text-muted-foreground">{m.login}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                disabled={pending}
                onClick={() => run(() => removeFromGroupAction(m.id), t("Guruhdan chiqarildi"))}
              >
                <UserMinus /> <span className="hidden sm:inline">{t("Chiqarish")}</span>
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function AssignDialog({ groupId, groupName, candidates }: { groupId: string; groupName: string; candidates: Cadet[] }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [pending, startTransition] = useTransition();

  function toggle(id: string, on: boolean) {
    setSelected((s) => (on ? [...s, id] : s.filter((x) => x !== id)));
  }

  function submit() {
    startTransition(async () => {
      const res = await assignCadetsAction(groupId, selected);
      if (res.ok) {
        toast.success(t("{n} ta kursant «{name}» guruhiga qo'shildi", { n: selected.length, name: groupName }));
        setSelected([]);
        setOpen(false);
      } else toast.error(res.error ?? t("Xatolik"));
    });
  }

  return (
    <Dialog open={open} onOpenChange={(o) => (setOpen(o), o || setSelected([]))}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <UserPlus /> {t("Qo'shish")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t("«{name}» guruhiga kursant qo'shish", { name: groupName })}</DialogTitle>
          <DialogDescription>{t("Faqat guruhsiz kursantlar ko'rsatiladi")}</DialogDescription>
        </DialogHeader>
        {candidates.length === 0 ? (
          <p className="rounded-lg bg-muted p-4 text-center text-sm text-muted-foreground">
            {t("Guruhsiz kursant yo'q. Yangi kursantni «Foydalanuvchilar» bo'limida qo'shing.")}
          </p>
        ) : (
          <ul className="max-h-72 divide-y overflow-y-auto rounded-lg border">
            {candidates.map((c) => (
              <li key={c.id}>
                <label className="flex cursor-pointer items-center gap-3 px-3 py-2.5 hover:bg-muted/50">
                  <Checkbox checked={selected.includes(c.id)} onCheckedChange={(v) => toggle(c.id, v === true)} />
                  <span className="flex-1 text-sm font-medium">{c.fullName}</span>
                  <span className="font-mono text-xs text-muted-foreground">{c.login}</span>
                </label>
              </li>
            ))}
          </ul>
        )}
        <DialogFooter>
          <Button onClick={submit} disabled={pending || selected.length === 0}>
            {pending && <Loader2 className="animate-spin" />}
            {t("Qo'shish")}{selected.length ? ` (${selected.length})` : ""}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
