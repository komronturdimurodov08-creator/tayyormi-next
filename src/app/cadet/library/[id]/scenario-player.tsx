"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Loader2, Pause, Play, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useT } from "@/i18n/client";
import { generateScenarioAction } from "../actions";

type Scene = { heading: string; text: string };

export function GenerateScenario({ articleId }: { articleId: string }) {
  const t = useT();
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string>();
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed bg-card px-6 py-10 text-center">
      <Sparkles className="size-8 text-gold" />
      <p className="mt-3 font-medium">{t("Bu modda uchun voqeali misol hali yo'q")}</p>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">
        {t("Modda mazmuni qisqa kazus ko'rinishida tushuntiriladi. Yaratish bir necha soniya oladi.")}
      </p>
      <Button
        className="mt-4"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const r = await generateScenarioAction(articleId);
            if (r.error) setError(r.error);
            else router.refresh();
          })
        }
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
        {t("Voqeali misol yaratish")}
      </Button>
      {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
    </div>
  );
}

/** Sahnalar ketma-ketligi: avtomatik o'ynatish yoki qo'lda o'tish. */
export function ScenarioPlayer({ title, scenes, keyPoints }: { title: string; scenes: Scene[]; keyPoints: string[] }) {
  const t = useT();
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const last = i === scenes.length;

  useEffect(() => {
    if (!playing) return;
    if (i >= scenes.length) {
      setPlaying(false);
      return;
    }
    const ms = Math.min(14000, Math.max(5000, scenes[i].text.length * 55));
    const id = setTimeout(() => setI((n) => n + 1), ms);
    return () => clearTimeout(id);
  }, [playing, i, scenes]);

  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
      <div className="bg-gradient-to-br from-primary to-[oklch(0.26_0.08_262)] px-6 py-8 text-primary-foreground sm:px-10 sm:py-12">
        <p className="text-xs font-semibold tracking-[0.18em] text-gold uppercase">
          {last ? t("Asosiy xulosalar") : `${i + 1} / ${scenes.length} · ${scenes[i].heading}`}
        </p>
        <div className="mt-3 min-h-32">
          {last ? (
            <ul className="list-disc space-y-2 pl-5 text-base sm:text-lg">
              {keyPoints.map((k) => (
                <li key={k}>{k}</li>
              ))}
            </ul>
          ) : (
            <p className="text-lg leading-relaxed sm:text-xl">{scenes[i].text}</p>
          )}
        </div>
      </div>
      <div className="flex items-center justify-between gap-3 border-t p-3">
        <p className="hidden min-w-0 truncate text-sm text-muted-foreground sm:block">{title}</p>
        <div className="ml-auto flex items-center gap-1.5">
          <Button
            variant="outline"
            size="icon"
            aria-label={t("Oldingi")}
            disabled={i === 0}
            onClick={() => {
              setPlaying(false);
              setI(i - 1);
            }}
          >
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              if (last) setI(0);
              setPlaying((p) => !p);
            }}
          >
            {playing ? <Pause className="size-4" /> : <Play className="size-4" />}
            {playing ? t("To'xtatish") : last ? t("Qayta ko'rish") : t("O'ynatish")}
          </Button>
          <Button
            variant="outline"
            size="icon"
            aria-label={t("Keyingi")}
            disabled={last}
            onClick={() => {
              setPlaying(false);
              setI(i + 1);
            }}
          >
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
