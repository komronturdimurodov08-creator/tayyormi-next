"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";

/**
 * Login sahifasining orqa foni: rasmlar sekin yaqinlashib (Ken Burns), bir-biriga
 * yumshoq o'tib (crossfade) almashadi. Pastda joriy rasmni ko'rsatuvchi nuqtalar bor.
 * pos — rasmdagi asosiy odamlar kadrda qolishi uchun object-position.
 */
const SLIDES = [
  { src: "/images/login-hero-hd.jpg", pos: "30% 30%", origin: "30% 35%" },
  { src: "/images/slide-aerial.jpg", pos: "50% 50%", origin: "50% 45%" },
  { src: "/images/slide-parade.jpg", pos: "55% 40%", origin: "60% 50%" },
  { src: "/images/slide-march.jpg", pos: "50% 40%", origin: "40% 55%" },
  { src: "/images/slide-salute.jpg", pos: "35% 30%", origin: "30% 40%" },
  { src: "/images/slide-control.jpg", pos: "45% 30%", origin: "50% 55%" },
] as const;

const INTERVAL = 7000;

/**
 * dots: "bottom" — pastda markazda (login), "right" — o'ng chetda tik (bosh sahifa), false — yo'q.
 */
export function BackgroundSlideshow({ dots = "bottom" }: { dots?: "bottom" | "right" | false }) {
  const t = useT();
  const [current, setCurrent] = useState(0);
  const [previous, setPrevious] = useState<number | null>(null);

  function go(next: number) {
    setPrevious(current);
    setCurrent(next);
  }

  // Avtomatik almashtirish; qo'lda tanlansa taymer qaytadan boshlanadi
  useEffect(() => {
    const id = setTimeout(() => {
      setPrevious(current);
      setCurrent((c) => (c + 1) % SLIDES.length);
    }, INTERVAL);
    return () => clearTimeout(id);
  }, [current]);

  return (
    <>
      <div aria-hidden className="absolute inset-0 -z-30 overflow-hidden bg-primary">
        {SLIDES.map((s, i) => {
          const active = i === current;
          // Chiqib ketayotgan rasm ham harakatda qoladi, aks holda o'chish paytida "sakrab" ketadi
          const moving = active || i === previous;
          return (
            <Image
              key={s.src}
              src={s.src}
              alt=""
              fill
              sizes="100vw"
              quality={90}
              priority={i === 0}
              style={{ objectPosition: s.pos, transformOrigin: s.origin }}
              className={cn(
                "object-cover transition-opacity duration-[1600ms] ease-in-out will-change-[opacity,transform]",
                active ? "opacity-100" : "opacity-0",
                moving && "animate-kenburns",
              )}
            />
          );
        })}
      </div>

      {dots && (
        <div
          className={cn(
            "absolute z-10 flex gap-2",
            dots === "bottom" && "inset-x-0 bottom-5 justify-center lg:bottom-8",
            dots === "right" && "top-1/2 right-6 hidden -translate-y-1/2 flex-col items-center lg:flex",
          )}
          role="tablist"
          aria-label={t("Fon rasmlari")}
        >
          {SLIDES.map((s, i) => (
            <button
              key={s.src}
              type="button"
              role="tab"
              aria-selected={i === current}
              aria-label={t("{n}-rasm", { n: i + 1 })}
              onClick={() => i !== current && go(i)}
              className={cn(
                "rounded-full transition-all duration-500",
                dots === "bottom" ? "h-1.5" : "w-1.5",
                i === current
                  ? cn("bg-gold", dots === "bottom" ? "w-8" : "h-8")
                  : cn("bg-white/35 hover:bg-white/60", dots === "bottom" ? "w-3" : "h-3"),
              )}
            />
          ))}
        </div>
      )}
    </>
  );
}
