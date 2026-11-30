import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Raqamli ko'rsatkich kartochkasi (panellardagi umumiy ko'rinish uchun). href berilsa — bosiladigan. */
export function StatCard({
  icon: Icon,
  label,
  value,
  hint,
  hintTone,
  href,
  tone = "primary",
}: {
  icon: LucideIcon;
  label: string;
  value: string | number;
  hint?: string;
  /** ok — yashil nuqta, warn — sariq nuqta */
  hintTone?: "ok" | "warn";
  href?: string;
  tone?: "primary" | "gold" | "muted" | "danger";
}) {
  const tones = {
    primary: "bg-primary/10 text-primary",
    gold: "bg-gold/20 text-gold-foreground",
    muted: "bg-muted text-muted-foreground",
    danger: "bg-destructive/10 text-destructive",
  };
  const dots = { ok: "bg-ready-green", warn: "bg-ready-yellow" };

  const body = (
    <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] font-medium text-muted-foreground">{label}</p>
        <span className={cn("grid size-10 shrink-0 place-items-center rounded-xl", tones[tone])}>
          <Icon className="size-[18px]" />
        </span>
      </div>
      <p className="mt-5 text-4xl leading-none font-semibold tracking-tight tabular-nums">{value}</p>
      <p className="mt-3 flex min-h-4 items-center gap-1.5 text-xs text-muted-foreground">
        {hint && (
          <>
            {hintTone && <span className={cn("size-1.5 rounded-full", dots[hintTone])} />}
            {hint}
          </>
        )}
      </p>
    </>
  );

  const cls = "block rounded-2xl border bg-card p-4 shadow-xs sm:p-5";
  return href ? (
    <Link href={href} className={cn(cls, "transition hover:border-primary/25 hover:shadow-md")}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  );
}

/** Keyingi bosqichda to'ldiriladigan bo'lim uchun chiroyli bo'sh holat. */
export function ComingSoon({ title, text, icon: Icon }: { title: string; text: string; icon: LucideIcon }) {
  return (
    <div className="flex flex-col items-center rounded-xl border border-dashed bg-card px-6 py-14 text-center">
      <span className="grid size-14 place-items-center rounded-2xl bg-primary text-gold">
        <Icon className="size-7" />
      </span>
      <h2 className="mt-4 text-lg font-semibold">{title}</h2>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">{text}</p>
    </div>
  );
}
