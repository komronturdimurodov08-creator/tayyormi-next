"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AlertCircle, FileUp, Loader2, Trash2, Type, Upload } from "lucide-react";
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
import { deleteMaterialAction, uploadMaterialAction, type UploadResult } from "./actions";

export function SubjectSwitcher({ subjects, current }: { subjects: { id: string; name: string }[]; current: string }) {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  if (subjects.length < 2) return <p className="font-medium">{subjects[0]?.name}</p>;
  return (
    <Select value={current} onValueChange={(v) => router.replace(`${pathname}?subject=${v}`)}>
      <SelectTrigger className="w-full bg-card sm:w-72" aria-label={t("Fan")}>
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {subjects.map((s) => (
          <SelectItem key={s.id} value={s.id}>
            {s.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export function UploadMaterialDialog({ topics }: { topics: { id: string; title: string }[] }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"file" | "text">("file");
  const [topicId, setTopicId] = useState(topics[0]?.id ?? "");
  const [fileName, setFileName] = useState("");
  const [state, action, pending] = useActionState<UploadResult, FormData>(uploadMaterialAction, { ok: false });

  useEffect(() => {
    if (state.ok) {
      toast.success(t("Material saqlandi: {n} ta bo'lak", { n: state.chunks ?? 0 }));
      setOpen(false);
      setFileName("");
    }
  }, [state, t]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button disabled={topics.length === 0}>
          <Upload /> {t("Material yuklash")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>{t("Material yuklash")}</DialogTitle>
          <DialogDescription>{t("PDF yoki DOCX (4 MB gacha) yoki matnni nusxalab qo'ying")}</DialogDescription>
        </DialogHeader>

        <form action={action} className="space-y-4" key={open ? "o" : "c"}>
          <input type="hidden" name="mode" value={mode} />
          {state.error && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
              <AlertCircle className="mt-0.5 size-4 shrink-0" /> {state.error}
            </div>
          )}

          <div className="space-y-2">
            <Label>{t("Mavzu")}</Label>
            <Select name="topicId" value={topicId} onValueChange={setTopicId}>
              <SelectTrigger className="w-full">
                <SelectValue placeholder={t("Mavzuni tanlang")} />
              </SelectTrigger>
              <SelectContent>
                {topics.map((tp) => (
                  <SelectItem key={tp.id} value={tp.id}>
                    {tp.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-2 gap-1 rounded-lg bg-muted p-1">
            {(
              [
                { v: "file", label: t("Fayl (PDF/DOCX)"), icon: FileUp },
                { v: "text", label: t("Matn kiritish"), icon: Type },
              ] as const
            ).map(({ v, label, icon: Icon }) => (
              <button
                key={v}
                type="button"
                onClick={() => setMode(v)}
                className={cn(
                  "flex items-center justify-center gap-2 rounded-md py-2 text-sm font-medium transition",
                  mode === v ? "bg-card shadow-sm" : "text-muted-foreground",
                )}
              >
                <Icon className="size-4" /> {label}
              </button>
            ))}
          </div>

          <div className="space-y-2">
            <Label htmlFor="title">{t("Material nomi")} {mode === "file" && <span className="text-muted-foreground">{t("(ixtiyoriy)")}</span>}</Label>
            <Input id="title" name="title" placeholder={mode === "file" ? t("Fayl nomidan olinadi") : t("Masalan: 3-ma'ruza konspekti")} />
          </div>

          {mode === "file" ? (
            <label
              className={cn(
                "flex cursor-pointer flex-col items-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition hover:border-primary/40 hover:bg-muted/40",
                fileName && "border-primary/40 bg-primary/5",
              )}
            >
              <FileUp className="size-8 text-primary" />
              <span className="text-sm font-medium">{fileName || t("Faylni tanlang")}</span>
              <span className="text-xs text-muted-foreground">{t("PDF yoki DOCX, 4 MB gacha")}</span>
              <input
                type="file"
                name="file"
                accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                className="sr-only"
                onChange={(e) => setFileName(e.target.files?.[0]?.name ?? "")}
              />
            </label>
          ) : (
            <div className="space-y-2">
              <Label htmlFor="text">{t("Matn")}</Label>
              <textarea
                id="text"
                name="text"
                rows={10}
                className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                placeholder={t("Ma'ruza yoki darslik matnini shu yerga qo'ying")}
              />
            </div>
          )}

          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="animate-spin" />}
              {pending ? t("Matn ajratilmoqda...") : t("Saqlash")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function DeleteMaterialButton({ id, title }: { id: string; title: string }) {
  const t = useT();
  const [pending, start] = useTransition();
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={t("O'chirish")}
      disabled={pending}
      onClick={() => {
        if (!confirm(t("«{name}» materiali o'chirilsinmi? Undan tuzilgan savollar manbasiz qoladi.", { name: title }))) return;
        start(async () => {
          const r = await deleteMaterialAction(id);
          if (r.ok) toast.success(t("Material o'chirildi"));
          else toast.error(r.error ?? t("Xatolik"));
        });
      }}
    >
      {pending ? <Loader2 className="animate-spin" /> : <Trash2 className="text-muted-foreground" />}
    </Button>
  );
}
