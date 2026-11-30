"use client";

import Image from "next/image";
import Link from "next/link";
import { toast } from "sonner";
import { ArrowRight, Clock, Lock } from "lucide-react";
import { structureLabel } from "@/i18n";
import { useT } from "@/i18n/client";
import { STRUCTURES } from "@/lib/structures";
import { cn } from "@/lib/utils";

/**
 * Bosh sahifadagi tuzilmalar.
 * Faol tuzilma (Bojxona) — katta «featured» kartochka, qolgan 4 tasi 2×2 to'rda.
 * Faol bo'lmaganlari bosilganda «Tez orada» xabari chiqadi.
 */
export function StructureGrid() {
  const t = useT();
  const active = STRUCTURES.filter((s) => s.isActive);
  const soon = STRUCTURES.filter((s) => !s.isActive);

  return (
    <div className="grid gap-5 lg:grid-cols-5">
      {active.map((s) => (
        <Link
          key={s.code}
          href={`/login?structure=${s.code}`}
          className="group relative isolate flex flex-col overflow-hidden rounded-2xl bg-primary p-6 text-primary-foreground shadow-lg ring-1 ring-primary/10 transition duration-300 hover:-translate-y-1 hover:shadow-2xl sm:p-8 lg:col-span-2"
        >
          {/* Fon bezagi: oltin nur va nozik to'r */}
          <div className="absolute -top-24 -right-24 -z-10 size-72 rounded-full bg-gold/25 blur-3xl" />
          <div className="bg-grid absolute inset-0 -z-10 opacity-[0.07]" />

          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gold px-3 py-1 text-xs font-semibold text-gold-foreground">
              <span className="size-1.5 animate-pulse rounded-full bg-gold-foreground" />
              {t("home.activeLabel")}
            </span>
            <span className="text-xs font-medium tracking-widest text-primary-foreground/60 uppercase">MVP</span>
          </div>

          <div className="relative mx-auto my-8 grid size-44 place-items-center sm:size-52">
            <div className="absolute inset-0 rounded-full bg-gradient-to-b from-white/15 to-white/0 ring-1 ring-white/15" />
            <div className="absolute inset-3 rounded-full ring-1 ring-gold/40" />
            <Image
              src={`/emblems/${s.code}.png`}
              alt={structureLabel(t, s.code, s.name)}
              width={320}
              height={320}
              priority
              className="relative size-36 object-contain drop-shadow-[0_10px_20px_rgba(0,0,0,0.45)] transition-transform duration-500 group-hover:scale-105 sm:size-44"
            />
          </div>

          <div className="mt-auto">
            <h3 className="text-2xl font-bold">{structureLabel(t, s.code, s.name)}</h3>
            <p className="mt-2 text-sm text-primary-foreground/75">{t("home.activeDesc")}</p>
            <span className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gold px-4 py-3 text-sm font-semibold whitespace-nowrap sm:px-5 sm:text-base text-gold-foreground transition group-hover:brightness-105">
              {t("home.cta")}
              <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
            </span>
          </div>
        </Link>
      ))}

      <div className="grid gap-5 sm:grid-cols-2 lg:col-span-3">
        {soon.map((s) => (
          <button
            key={s.code}
            type="button"
            onClick={() => toast.info(t("home.soonToast"))}
            aria-label={`${structureLabel(t, s.code, s.name)} — ${t("home.soonBadge")}`}
            className="group relative flex flex-col items-center overflow-hidden rounded-2xl border bg-card p-6 text-center transition duration-300 hover:border-primary/20 hover:shadow-md"
          >
            <span className="absolute top-4 right-4 inline-flex items-center gap-1 rounded-full bg-muted px-2.5 py-1 text-[11px] font-semibold text-muted-foreground">
              <Lock className="size-3" />
              {t("home.soonBadge")}
            </span>

            <div className="relative mt-4 grid size-28 place-items-center">
              <div className="absolute inset-0 rounded-full bg-gradient-to-b from-muted to-transparent" />
              <Image
                src={`/emblems/${s.code}.png`}
                alt={structureLabel(t, s.code, s.name)}
                width={320}
                height={320}
                className={cn(
                  "relative size-24 object-contain opacity-85 grayscale-[55%] drop-shadow-md transition duration-500",
                  "group-hover:opacity-100 group-hover:grayscale-0",
                )}
              />
            </div>

            <h3 className="mt-5 leading-snug font-semibold text-foreground/80">{structureLabel(t, s.code, s.name)}</h3>
            <p className="mt-1 inline-flex items-center gap-1.5 text-xs text-muted-foreground">
              <Clock className="size-3.5" />
              {t("home.soonDesc")}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}
