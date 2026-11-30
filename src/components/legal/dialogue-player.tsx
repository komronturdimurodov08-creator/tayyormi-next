"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, MapPin, Mic, Pause, Play, RotateCcw, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { LOCATION_LABEL, type Location } from "@/lib/legal/locations";
import { Backdrop, Character, SCENE_CSS } from "./scene-art";

type Kind = "NARRATOR" | "OFFICER" | "PARTICIPANT" | "OTHER";
type Character = { id: string; name: string; label: string; kind: Kind; gender?: "M" | "F" };
type Line = { speaker: string; text: string; audio?: string; key?: boolean; focus?: string; source?: string };
type Scene = { heading: string; location?: Location; lines: Line[] };
export type DialogueData = { title: string; characters: Character[]; scenes: Scene[]; keyPoints: string[] };

/** Muhim iborani ajratib ko'rsatadi. */
function Highlighted({ text, focus }: { text: string; focus?: string }) {
  const at = focus ? text.toLowerCase().indexOf(focus.toLowerCase()) : -1;
  if (!focus || at < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, at)}
      <mark className="rounded bg-gold/90 px-1 text-gold-foreground">{text.slice(at, at + focus.length)}</mark>
      {text.slice(at + focus.length)}
    </>
  );
}

/** Multfilm uslubidagi ovozli kazus: sahna fonida personajlar gaplashadi, pastda subtitr. */
export function DialoguePlayer({ data }: { data: DialogueData }) {
  const flat = useMemo(
    () => data.scenes.flatMap((s, si) => s.lines.map((l) => ({ ...l, scene: si }))),
    [data],
  );
  const chars = useMemo(() => new Map(data.characters.map((c, i) => [c.id, { ...c, index: i }])), [data]);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const done = i >= flat.length;
  const line = flat[Math.min(i, flat.length - 1)];
  const scene = data.scenes[line.scene];
  const speaker = chars.get(line.speaker);

  // Sahnada ko'rinadigan personajlar: shu sahnada gaplashganlar (diktorsiz), eng ko'pi 3 ta
  const cast = useMemo(() => {
    const ids = [...new Set(scene.lines.map((l) => l.speaker))];
    let list = ids.map((id) => chars.get(id)).filter((c): c is NonNullable<typeof c> => !!c && c.kind !== "NARRATOR");
    if (list.length === 0) list = data.characters.map((c, idx) => ({ ...c, index: idx })).filter((c) => c.kind !== "NARRATOR");
    return list.slice(0, 3);
  }, [scene, chars, data.characters]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    if (!playing || done) {
      el.pause();
      return;
    }
    el.src = flat[i].audio ?? "";
    if (flat[i].audio) {
      el.play().catch(() => setPlaying(false));
    } else {
      const id = setTimeout(() => setI((n) => n + 1), Math.max(3000, flat[i].text.length * 55));
      return () => clearTimeout(id);
    }
  }, [playing, i, done, flat]);

  useEffect(() => {
    if (done) setPlaying(false);
  }, [done]);

  const positions = cast.length === 1 ? [50] : cast.length === 2 ? [27, 73] : [18, 50, 82];
  const isNarrator = speaker?.kind === "NARRATOR";

  return (
    <div className="overflow-hidden rounded-xl border bg-card shadow-xs">
      <audio ref={audioRef} onEnded={() => (line.key ? setTimeout(() => setI((n) => n + 1), 1400) : setI((n) => n + 1))} preload="auto" />
      <style>{SCENE_CSS}</style>

      {/* Sahna */}
      <div className="relative aspect-video w-full overflow-hidden bg-slate-900">
        <Backdrop location={scene.location ?? "CUSTOMS_OFFICE"} />

        <div className="absolute top-3 left-3 flex max-w-[85%] items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 text-xs font-medium text-white backdrop-blur-sm sm:text-sm">
          <MapPin className="size-3.5 shrink-0 text-gold" />
          <span className="truncate">
            {LOCATION_LABEL[scene.location ?? "CUSTOMS_OFFICE"]} · {scene.heading}
          </span>
        </div>

        {!done &&
          cast.map((c, k) => {
            const active = c.id === line.speaker;
            return (
              <div
                key={c.id}
                className="absolute bottom-[14%] flex h-[62%] -translate-x-1/2 flex-col items-center transition-all duration-500"
                style={{ left: `${positions[k]}%` }}
              >
                <span
                  className={cn(
                    "mb-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold whitespace-nowrap shadow transition sm:text-xs",
                    active ? "bg-gold text-gold-foreground" : "bg-black/50 text-white/80",
                  )}
                >
                  {c.name}
                </span>
                <div className="min-h-0 flex-1">
                  <Character kind={c.kind} gender={c.gender ?? "M"} index={c.index} speaking={active && playing} flip={cast.length > 1 && k === cast.length - 1} />
                </div>
              </div>
            );
          })}

        {/* Subtitr yoki xulosalar */}
        {done ? (
          <div className="absolute inset-0 grid place-items-center bg-black/70 p-6 backdrop-blur-sm">
            <div className="max-w-xl text-white">
              <p className="mb-3 text-xs font-semibold tracking-[0.18em] text-gold uppercase">Asosiy xulosalar</p>
              <ul className="list-disc space-y-2 pl-5 text-base sm:text-lg">
                {data.keyPoints.map((k) => (
                  <li key={k}>{k}</li>
                ))}
              </ul>
            </div>
          </div>
        ) : (
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/70 to-transparent px-4 pt-8 pb-3 sm:px-8 sm:pb-4">
            <p className={cn("mb-0.5 flex items-center gap-1.5 text-xs font-semibold sm:text-sm", isNarrator ? "text-sky-300" : "text-gold")}>
              {isNarrator && <Mic className="size-3.5" />}
              {speaker?.name}
              {speaker && <span className="font-normal text-white/60">· {speaker.label}</span>}
            </p>
            {line.key && (
              <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-gold px-2.5 py-0.5 text-[11px] font-bold text-gold-foreground sm:text-xs">
                <Star className="size-3" /> Muhim, yodda tuting{line.source ? ` · ${line.source}` : ""}
              </span>
            )}
            <p className={cn("leading-snug text-white", line.key ? "text-base font-medium sm:text-xl" : "text-sm sm:text-lg")}>
              <Highlighted text={line.text} focus={line.key ? line.focus : undefined} />
            </p>
          </div>
        )}
      </div>

      <div className="flex items-center gap-3 border-t p-3">
        <div className="hidden h-1.5 flex-1 overflow-hidden rounded-full bg-muted sm:block">
          <div className="h-full bg-gold transition-all" style={{ width: `${Math.min(100, (i / flat.length) * 100)}%` }} />
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <Button variant="outline" size="icon" aria-label="Oldingi" disabled={i === 0} onClick={() => setI(Math.max(0, i - 1))}>
            <ChevronLeft className="size-4" />
          </Button>
          <Button
            variant="outline"
            onClick={() => {
              if (done) {
                setI(0);
                setPlaying(true);
              } else setPlaying((p) => !p);
            }}
          >
            {done ? <RotateCcw className="size-4" /> : playing ? <Pause className="size-4" /> : <Play className="size-4" />}
            {done ? "Qayta ko'rish" : playing ? "To'xtatish" : "O'ynatish"}
          </Button>
          <Button variant="outline" size="icon" aria-label="Keyingi" disabled={done} onClick={() => setI(i + 1)}>
            <ChevronRight className="size-4" />
          </Button>
        </div>
      </div>
    </div>
  );
}
