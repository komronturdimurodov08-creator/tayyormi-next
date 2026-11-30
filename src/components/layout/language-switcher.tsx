"use client";

import { useTransition } from "react";
import { LOCALES } from "@/i18n/core";
import { setLocaleAction } from "@/i18n/actions";
import { useLocale } from "@/i18n/client";
import { cn } from "@/lib/utils";

/** Til almashtirgich (UZ / RU / EN). Tanlov cookie'da saqlanadi. tone="light" — rasm ustida (shisha). */
export function LanguageSwitcher({ tone = "dark" }: { tone?: "dark" | "light" }) {
  const light = tone === "light";
  const current = useLocale();
  const [pending, startTransition] = useTransition();

  return (
    <div
      role="group"
      aria-label="Language"
      className={cn(
        "flex items-center gap-1 rounded-full border p-1 text-xs font-semibold",
        light ? "border-white/20 bg-white/10 backdrop-blur-md" : "bg-card",
        pending && "opacity-70",
      )}
    >
      {LOCALES.map((l) => {
        const active = l.code === current;
        return (
          <button
            key={l.code}
            type="button"
            title={l.label}
            aria-pressed={active}
            disabled={pending}
            onClick={() => !active && startTransition(() => setLocaleAction(l.code))}
            className={cn(
              "rounded-full px-2.5 py-1 transition",
              active
                ? light
                  ? "bg-gold text-gold-foreground"
                  : "bg-primary text-primary-foreground"
                : light
                  ? "text-white/60 hover:text-white"
                  : "text-muted-foreground hover:text-foreground",
            )}
          >
            {l.short}
          </button>
        );
      })}
    </div>
  );
}
