import Link from "next/link";
import { ArrowRight, Bot, CheckCircle2, ClipboardCheck, Library, RefreshCcw, Sparkles } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { CONTROL_LABEL } from "@/lib/teacher";
import { INTL_LOCALE } from "@/i18n";
import { getLocale, getT } from "@/i18n/server";
import { cn } from "@/lib/utils";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Bosh sahifa") };
}

const DAY = 86_400_000;
const CARD = "min-w-0 rounded-[18px] border bg-card p-5";

/** Tayyorgarlik halqasi (prototip: r=50, qalinlik 12, oltin yoy). */
function Ring({ value }: { value: number | null }) {
  const len = 314;
  return (
    <div className="relative size-[132px] shrink-0">
      <svg viewBox="0 0 120 120" className="size-full" aria-hidden>
        <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(255,255,255,.14)" strokeWidth="12" />
        <circle
          cx="60"
          cy="60"
          r="50"
          fill="none"
          stroke="#e2a63b"
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={`${(len * (value ?? 0)) / 100} ${len}`}
          transform="rotate(-90 60 60)"
        />
      </svg>
      <b className="absolute inset-0 grid place-items-center text-3xl font-extrabold">{value != null ? `${value}%` : "—"}</b>
    </div>
  );
}

function CardHead({ title, aside }: { title: string; aside?: React.ReactNode }) {
  return (
    <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2.5">
      <h2 className="text-base font-bold">{title}</h2>
      {aside}
    </div>
  );
}

export default async function CadetHome() {
  const user = await requireRole("CADET");
  const t = await getT();
  const locale = await getLocale();
  const intl = INTL_LOCALE[locale];
  const today = new Date(new Date().toDateString());

  // Faqat o'z ma'lumotlari
  const [byTopic, mistakesDue, upcoming] = await Promise.all([
    db.attemptAnswer.groupBy({
      by: ["topicId", "isCorrect"],
      where: { attempt: { userId: user.id, status: "COMPLETED" }, topicId: { not: null } },
      _count: true,
    }),
    db.mistakeReview.count({ where: { userId: user.id, resolved: false, nextReviewAt: { lte: new Date() } } }),
    db.controlEvent.findMany({
      where: { subject: { structureId: user.structureId }, date: { gte: today } },
      orderBy: { date: "asc" },
      take: 4,
      include: { subject: { select: { name: true } } },
    }),
  ]);

  const stats = new Map<string, { ok: number; all: number }>();
  let answers = 0;
  let correct = 0;
  for (const row of byTopic) {
    const s = stats.get(row.topicId!) ?? { ok: 0, all: 0 };
    s.all += row._count;
    if (row.isCorrect) s.ok += row._count;
    stats.set(row.topicId!, s);
    answers += row._count;
    if (row.isCorrect) correct += row._count;
  }
  const accuracy = answers ? Math.round((correct / answers) * 100) : null;

  const weakIds = [...stats.entries()]
    .filter(([, s]) => s.all >= 3 && s.ok / s.all < 0.7)
    .sort((a, b) => a[1].ok / a[1].all - b[1].ok / b[1].all)
    .slice(0, 4)
    .map(([id]) => id);
  const topics = weakIds.length
    ? await db.topic.findMany({ where: { id: { in: weakIds } }, select: { id: true, title: true } })
    : [];
  const weak = weakIds.flatMap((id) => {
    const topic = topics.find((x) => x.id === id);
    const s = stats.get(id)!;
    return topic ? [{ id, title: topic.title, pct: Math.round((s.ok / s.all) * 100) }] : [];
  });

  const next = upcoming[0];
  const daysLeft = next ? Math.max(0, Math.ceil((next.date.getTime() - Date.now()) / DAY)) : null;
  const firstName = user.fullName.split(" ")[1] ?? user.fullName;

  const suggestions = [
    t("Qaysi mavzularni birinchi takrorlashim kerak?"),
    t("Qonun moddasini oson tilda tushuntiring"),
    t("Nazoratga qanday tayyorlanish bo'yicha reja tuzing"),
  ];

  return (
    <div className="flex flex-col gap-[18px]">
      <div>
        <h1 className="text-[26px] font-extrabold tracking-tight text-primary">{t("Salom, {name}", { name: firstName })}</h1>
        <p className="mt-1 text-[14.5px] text-muted-foreground">
          {mistakesDue > 0
            ? t("Bugun takrorlash uchun {n} ta savol kutmoqda.", { n: mistakesDue })
            : t("Bugun takrorlash uchun qarz yo'q. Yangi mavzuga o'tishingiz mumkin.")}
        </p>
      </div>

      {/* Hero + yaqin nazoratlar */}
      <div className="grid gap-[18px] xl:grid-cols-[2fr_1fr]">
        <section className="grid min-w-0 items-center gap-[26px] rounded-[18px] bg-primary p-6 text-white sm:grid-cols-[auto_1fr]">
          <div className="mx-auto sm:mx-0">
            <Ring value={accuracy} />
          </div>
          <div>
            <span className="text-xs font-bold tracking-[0.08em] text-gold uppercase">
              {next
                ? `${t(CONTROL_LABEL[next.kind])} ${t("nazorat")} · ${next.date.toLocaleDateString(intl)}`
                : t("Tayyorgarlik darajasi")}
            </span>
            <h2 className="mt-1.5 mb-0.5 text-2xl font-extrabold">
              {daysLeft != null ? t("{n} kun qoldi", { n: daysLeft }) : t("Nazorat sanasi belgilanmagan")}
            </h2>
            <p className="text-[14.5px] text-[#c6d0e6]">
              {accuracy != null
                ? weak.length
                  ? t("Hozirgi o'rtacha natijangiz {p}%. {n} ta zaif mavzuni yopsangiz, natija yanada oshadi.", { p: accuracy, n: weak.length })
                  : t("Hozirgi o'rtacha natijangiz {p}%. Zaif mavzular yo'q, shunday davom eting.", { p: accuracy })
                : t("Birinchi testni yechib, tayyorgarlik darajangizni aniqlang.")}
            </p>
            {weak.length > 0 && (
              <ul className="mt-3.5 flex flex-wrap gap-1.5">
                {weak.slice(0, 3).map((w) => (
                  <li key={w.id} className="flex max-w-full items-center gap-1.5 rounded-full bg-white/10 px-2.5 py-1.5 text-[12.5px] font-semibold">
                    <i className="size-[7px] shrink-0 rounded-full bg-[#f08b7f]" />
                    <span className="truncate">{w.title}</span>
                  </li>
                ))}
              </ul>
            )}
            <Link
              href="/cadet/exam"
              className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-[11px] bg-gold px-4 text-sm font-bold text-primary transition hover:brightness-105"
            >
              {t("Tayyorgarlikka o'tish")} <ArrowRight className="size-4" />
            </Link>
          </div>
        </section>

        <section className={CARD}>
          <CardHead
            title={t("Yaqin nazoratlar")}
            aside={
              <Link href="/cadet/schedule" className="text-[13px] font-semibold text-primary">
                {t("Jadval")}
              </Link>
            }
          />
          {upcoming.length === 0 ? (
            <p className="rounded-xl border border-dashed px-4 py-10 text-center text-sm text-muted-foreground">
              {t("Yaqin nazoratlar belgilanmagan")}
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {upcoming.map((e, i) => (
                <div
                  key={e.id}
                  className={cn(
                    "grid grid-cols-[52px_1fr] items-center gap-3 rounded-xl border px-3 py-2.5",
                    i === 0 && "border-gold bg-[#fdf3e1]",
                  )}
                >
                  <time className="text-[13.5px] font-bold text-primary">
                    {e.date.toLocaleDateString(intl, { day: "2-digit", month: "2-digit" })}
                  </time>
                  <div className="min-w-0">
                    <b className="block truncate text-sm">{e.subject.name}</b>
                    <small className={cn("text-[12.5px]", i === 0 ? "font-semibold text-[#8a5a0c]" : "text-muted-foreground")}>
                      {t(CONTROL_LABEL[e.kind])} · {t("{n} kun", { n: Math.max(0, Math.ceil((e.date.getTime() - Date.now()) / DAY)) })}
                    </small>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Zaif mavzular + Professor AI */}
      <div className="grid gap-[18px] lg:grid-cols-2">
        <section className={CARD}>
          <CardHead
            title={t("Zaif mavzular")}
            aside={
              answers > 0 && (
                <span className="rounded-md bg-[#fdf3e1] px-2 py-0.5 text-xs font-bold text-[#8a5a0c]">
                  {t("Yechilgan savollar")}: {answers}
                </span>
              )
            }
          />
          {weak.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-8 text-center">
              <CheckCircle2 className="size-8 text-ready-green" />
              <p className="max-w-xs text-sm text-muted-foreground">
                {answers ? t("Zaif mavzular aniqlanmadi. A'lo!") : t("Test yechganingizdan so'ng zaif mavzular shu yerda ko'rinadi.")}
              </p>
            </div>
          ) : (
            <div>
              {weak.map((w) => (
                <div key={w.id} className="flex items-center gap-3 border-t py-2.5 text-sm first:border-t-0">
                  <span className="min-w-0 flex-1 truncate">{w.title}</span>
                  <div className="h-[7px] w-24 shrink-0 overflow-hidden rounded-full bg-[#eef1f6]">
                    <i className={cn("block h-full rounded-full", w.pct < 40 ? "bg-[#c2453d]" : "bg-gold")} style={{ width: `${Math.max(w.pct, 4)}%` }} />
                  </div>
                  <em className="w-10 shrink-0 rounded-md bg-[#f0f3f8] py-0.5 text-center text-xs font-semibold not-italic text-[#55607a] tabular-nums">
                    {w.pct}%
                  </em>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className={CARD}>
          <CardHead
            title={t("Professor AI'dan so'rang")}
            aside={
              <span className="inline-flex items-center gap-1.5 rounded-md bg-[#fdf3e1] px-2 py-0.5 text-xs font-bold text-[#8a5a0c]">
                {t("Manbali javob")}
              </span>
            }
          />
          <form action="/cadet/professor" className="mb-3 flex gap-2">
            <input
              name="q"
              placeholder={t("Savolingizni yozing...")}
              aria-label={t("Savolingizni yozing...")}
              className="min-h-[46px] min-w-0 flex-1 rounded-xl border border-[#d5dbe7] bg-[#fafbfd] px-3.5 text-sm outline-none focus:border-primary/50"
            />
            <button type="submit" aria-label={t("Yuborish")} className="grid w-[46px] shrink-0 place-items-center rounded-xl bg-primary text-primary-foreground">
              <ArrowRight className="size-[18px]" />
            </button>
          </form>
          <div className="flex flex-col gap-2">
            {suggestions.map((s) => (
              <Link
                key={s}
                href={`/cadet/professor?q=${encodeURIComponent(s)}`}
                className="flex items-center gap-2 rounded-[10px] bg-[#f5f7fb] px-3 py-2.5 text-[13.5px] text-[#3b4660] transition hover:bg-[#edf0f7]"
              >
                <Sparkles className="size-3.5 shrink-0 text-gold" />
                {s}
              </Link>
            ))}
          </div>
        </section>
      </div>

      {/* Uchta mini-karta */}
      <div className="grid gap-[18px] md:grid-cols-3">
        <MiniCard
          icon={RefreshCcw}
          tone="bg-[#fbecea] text-[#c2453d]"
          title={mistakesDue > 0 ? t("Takrorlash: {n}", { n: mistakesDue }) : t("Bugun takrorlash")}
          text={mistakesDue > 0 ? t("Bugun takrorlash uchun {n} ta savol kutmoqda.", { n: mistakesDue }) : t("Bugun takrorlash uchun qarz yo'q. Yangi mavzuga o'tishingiz mumkin.")}
          href="/cadet/exam"
          cta={t("Mashq qilish")}
        />
        <MiniCard
          icon={Library}
          tone="bg-[#fdf3e1] text-[#8a5a0c]"
          title={t("Jonli kutubxona")}
          text={t("Moddalar va videolar")}
          href="/cadet/library"
          cta={t("Jonli kutubxona")}
        />
        <MiniCard
          icon={ClipboardCheck}
          tone="bg-[#eef2fa] text-primary"
          title={t("Imtihonga tayyorgarlik")}
          text={t("Test va kazuslar")}
          href="/cadet/exam"
          cta={t("Tayyorgarlikka o'tish")}
        />
      </div>
    </div>
  );
}

function MiniCard({
  icon: Icon,
  tone,
  title,
  text,
  href,
  cta,
}: {
  icon: typeof Bot;
  tone: string;
  title: string;
  text: string;
  href: string;
  cta: string;
}) {
  return (
    <section className={cn(CARD, "flex flex-col items-start gap-2.5")}>
      <span className={cn("grid size-10 place-items-center rounded-[11px]", tone)}>
        <Icon className="size-[18px]" />
      </span>
      <h3 className="text-[15px] font-bold">{title}</h3>
      <p className="text-[13.5px] text-muted-foreground">{text}</p>
      <Link href={href} className="mt-auto inline-flex min-h-[34px] items-center rounded-[9px] bg-primary px-3 text-[13px] font-semibold text-primary-foreground">
        {cta}
      </Link>
    </section>
  );
}
