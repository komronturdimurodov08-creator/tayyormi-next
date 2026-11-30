"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, FileJson, Loader2, Pencil, Plus, Search, Trash2 } from "lucide-react";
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
import { deleteArticleAction, importLawJsonAction, saveArticleAction, type LawResult } from "./actions";

type Option = { id: string; title: string };
type Article = { id: string; documentId: string; number: string; title: string; text: string; topicId: string | null };

function ErrorBox({ text }: { text?: string }) {
  if (!text) return null;
  return (
    <div role="alert" className="flex items-start gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm text-destructive">
      <AlertCircle className="mt-0.5 size-4 shrink-0" /> {text}
    </div>
  );
}

export function ArticleSearch({ q }: { q: string }) {
  const t = useT();
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [text, setText] = useState(q);
  const [pending, start] = useTransition();

  useEffect(() => {
    if (text === q) return;
    const id = setTimeout(() => {
      const next = new URLSearchParams(params);
      if (text.trim()) next.set("q", text.trim());
      else next.delete("q");
      start(() => router.replace(`${pathname}?${next}`, { scroll: false }));
    }, 300);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  return (
    <div className="relative w-full sm:max-w-xs">
      <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input value={text} onChange={(e) => setText(e.target.value)} placeholder={t("Raqam, sarlavha yoki matn")} className="pl-9" aria-label={t("Moddalarni qidirish")} />
      {pending && <Loader2 className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted-foreground" />}
    </div>
  );
}

export function ImportJsonDialog() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [fileName, setFileName] = useState("");
  const [state, action, pending] = useActionState<LawResult, FormData>(importLawJsonAction, { ok: false });

  useEffect(() => {
    if (state.ok) {
      toast.success(t("Import tugadi: {summary}", { summary: state.summary ?? "" }));
      setOpen(false);
      setFileName("");
    }
  }, [state, t]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline">
          <FileJson /> {t("JSON import")}
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>{t("Moddalarni JSON'dan import qilish")}</DialogTitle>
          <DialogDescription>{t("Mavjud moddalar raqami bo'yicha yangilanadi, yangilari qo'shiladi.")}</DialogDescription>
        </DialogHeader>
        <pre className="overflow-x-auto rounded-lg bg-muted p-3 text-xs leading-relaxed">{`{
  "hujjat": "O'zbekiston Respublikasining Bojxona kodeksi",
  "manba_url": "https://lex.uz/...",
  "moddalar": [
    { "raqam": "1", "sarlavha": "...", "matn": "...", "mavzu": "..." }
  ]
}`}</pre>
        <p className="text-xs text-muted-foreground">
          {t("«mavzu» fandagi mavzu nomi bilan bir xil bo'lsa, modda o'sha mavzuga avtomatik bog'lanadi.")}
        </p>
        <form action={action} className="space-y-4" key={open ? "o" : "c"}>
          <ErrorBox text={state.error} />
          <label className="flex cursor-pointer items-center gap-3 rounded-xl border-2 border-dashed p-4 hover:bg-muted/40">
            <FileJson className="size-7 text-primary" />
            <span className="text-sm font-medium">{fileName || t("JSON faylni tanlang")}</span>
            <input
              type="file"
              name="file"
              accept=".json,application/json"
              className="sr-only"
              onChange={(e) => setFileName(e.target.files?.[0]?.name ?? "")}
            />
          </label>
          <DialogFooter>
            <Button type="submit" disabled={pending || !fileName}>
              {pending && <Loader2 className="animate-spin" />} {t("Import qilish")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Modda qo'shish yoki tahrirlash oynasi. article berilsa — tahrirlash. */
export function ArticleDialog({
  documents,
  topics,
  defaultDocumentId,
  article,
  open: controlled,
  onOpenChange,
}: {
  documents: Option[];
  topics: Option[];
  defaultDocumentId?: string;
  article?: Article;
  open?: boolean;
  onOpenChange?: (o: boolean) => void;
}) {
  const t = useT();
  const [inner, setInner] = useState(false);
  const open = controlled ?? inner;
  const setOpen = onOpenChange ?? setInner;
  const [state, action, pending] = useActionState<LawResult, FormData>(saveArticleAction, { ok: false });

  useEffect(() => {
    if (state.ok) {
      toast.success(t("Modda saqlandi"));
      setOpen(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state]);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {!article && (
        <DialogTrigger asChild>
          <Button>
            <Plus /> {t("Modda qo'shish")}
          </Button>
        </DialogTrigger>
      )}
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{article ? t("{n}-moddani tahrirlash", { n: article.number }) : t("Yangi modda")}</DialogTitle>
          <DialogDescription>{t("Matnni lex.uz'dagi rasmiy manbadan aynan ko'chiring.")}</DialogDescription>
        </DialogHeader>
        <form action={action} className="space-y-4" key={open ? "o" : "c"}>
          {article && <input type="hidden" name="id" value={article.id} />}
          <ErrorBox text={state.error} />
          <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
            <div className="space-y-2">
              <Label>{t("Hujjat")}</Label>
              <Select name="documentId" defaultValue={article?.documentId ?? defaultDocumentId}>
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {documents.map((d) => (
                    <SelectItem key={d.id} value={d.id}>
                      {d.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="number">{t("Modda raqami")}</Label>
              <Input id="number" name="number" required defaultValue={article?.number} placeholder="12" />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="atitle">{t("Sarlavha")}</Label>
            <Input id="atitle" name="title" defaultValue={article?.title} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="text">{t("Modda matni")}</Label>
            <textarea
              id="text"
              name="text"
              required
              rows={9}
              defaultValue={article?.text}
              className="w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            />
          </div>
          <div className="space-y-2">
            <Label>{t("Mavzu")}</Label>
            <Select name="topicId" defaultValue={article?.topicId ?? "none"}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">{t("Bog'lanmagan")}</SelectItem>
                {topics.map((tp) => (
                  <SelectItem key={tp.id} value={tp.id}>
                    {tp.title}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <DialogFooter>
            <Button type="submit" disabled={pending}>
              {pending && <Loader2 className="animate-spin" />} {t("Saqlash")}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ArticleActions({ article, documents, topics }: { article: Article; documents: Option[]; topics: Option[] }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  return (
    <div className="flex shrink-0 items-start gap-1">
      <Button variant="ghost" size="icon" aria-label={t("Tahrirlash")} onClick={() => setOpen(true)}>
        <Pencil />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        aria-label={t("O'chirish")}
        disabled={pending}
        onClick={() => {
          if (!confirm(t("{n}-modda o'chirilsinmi?", { n: article.number }))) return;
          start(async () => {
            const r = await deleteArticleAction(article.id);
            if (r.ok) toast.success(t("Modda o'chirildi"));
            else toast.error(r.error ?? t("Xatolik"));
          });
        }}
      >
        {pending ? <Loader2 className="animate-spin" /> : <Trash2 className="text-muted-foreground" />}
      </Button>
      <ArticleDialog documents={documents} topics={topics} article={article} open={open} onOpenChange={setOpen} />
    </div>
  );
}
