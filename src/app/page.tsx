import { Fragment } from "react";
import Link from "next/link";
import { ArrowRight, BookCheck, ChevronDown, Gauge, Scale } from "lucide-react";
import { BackgroundSlideshow } from "@/components/brand/background-slideshow";
import { Logo } from "@/components/brand/logo";
import { SiteHeader } from "@/components/layout/site-header";
import { StructureGrid } from "@/components/home/structure-grid";
import { getT } from "@/i18n/server";

export default async function HomePage() {
  const t = await getT();
  const features = [
    { icon: BookCheck, text: t("home.features.sources") },
    { icon: Scale, text: t("home.features.cases") },
    { icon: Gauge, text: t("home.features.forecast") },
  ];
  const steps = ["1", "2", "3"].map((n) => ({ n, text: t(`home.steps.${n}`) }));
  const slogan = t("home.heroSlogan").split("·").map((w) => w.trim());

  return (
    <div className="flex min-h-dvh flex-col">
      <main className="flex-1">
        {/* ───────── Hero ───────── */}
        <section className="relative isolate overflow-hidden bg-primary text-white">
          <BackgroundSlideshow dots="right" />
          {/* Chapda quyuq (matn o'qilishi uchun), o'ngda rasm ochiq; pastda keyingi bo'limga silliq o'tish */}
          <div className="absolute inset-0 -z-20 bg-gradient-to-r from-primary/95 via-primary/70 to-primary/15" />
          <div className="absolute inset-0 -z-20 bg-gradient-to-b from-primary/60 via-transparent to-primary" />
          <div className="bg-grid absolute inset-0 -z-10 opacity-[0.04]" />

          <SiteHeader />

          <div className="mx-auto max-w-6xl px-4 pt-36 pb-44 sm:px-6 sm:pt-44 sm:pb-56 lg:pt-52">
            <p className="inline-flex items-center gap-3 text-xs font-semibold tracking-[0.24em] text-gold uppercase">
              <span className="h-px w-10 bg-gold" />
              {t("home.eyebrow")}
            </p>

            <h1 className="mt-6 max-w-3xl">
              <span className="block text-4xl leading-[1.08] font-bold tracking-tight text-balance sm:text-6xl lg:text-7xl">
                {t("home.heroTitle")}
              </span>
              {/* Shior: oltin, uch so'z romb bilan ajratilgan */}
              <span className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-2xl font-semibold text-gold sm:text-4xl">
                {slogan.map((w, i) => (
                  <Fragment key={w}>
                    {i > 0 && <span className="size-2 rotate-45 bg-gold/60 sm:size-2.5" aria-hidden />}
                    <span>{w}</span>
                  </Fragment>
                ))}
              </span>
            </h1>

            <p className="mt-7 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg">{t("home.heroText")}</p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link
                href="/login"
                className="group inline-flex h-12 items-center gap-2 rounded-xl bg-gold px-6 text-base font-semibold text-gold-foreground shadow-lg shadow-black/25 transition hover:brightness-105"
              >
                {t("home.cta")}
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <a
                href="#qanday-ishlaydi"
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-6 text-base font-medium backdrop-blur-md transition hover:bg-white/20"
              >
                {t("home.ctaSecondary")}
                <ChevronDown className="size-4" />
              </a>
            </div>

            {/* Imkoniyatlar: shisha kartochkalar */}
            <ul className="mt-14 grid max-w-4xl gap-3 sm:grid-cols-3">
              {features.map(({ icon: Icon, text }) => (
                <li
                  key={text}
                  className="flex items-start gap-3 rounded-2xl border border-white/15 bg-white/[0.07] p-4 backdrop-blur-md"
                >
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-gold/20 text-gold ring-1 ring-gold/30">
                    <Icon className="size-4.5" />
                  </span>
                  <span className="pt-0.5 text-sm leading-snug font-medium text-white/90">{text}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        {/* ───────── Tuzilmalar: hero ustiga chiqib turadi ───────── */}
        <section className="relative mx-auto -mt-28 max-w-6xl px-4 sm:-mt-32 sm:px-6">
          <div className="rounded-3xl border bg-background/95 p-5 shadow-2xl shadow-primary/20 backdrop-blur sm:p-8">
            <div className="mb-6 flex flex-col gap-1">
              <h2 className="text-2xl font-bold text-primary sm:text-3xl">{t("home.title")}</h2>
              <p className="text-sm text-muted-foreground sm:text-base">{t("home.subtitle")}</p>
            </div>
            <StructureGrid />
          </div>
        </section>

        {/* ───────── Qanday ishlaydi ───────── */}
        <section id="qanday-ishlaydi" className="mx-auto max-w-6xl scroll-mt-8 px-4 py-20 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-semibold tracking-[0.24em] text-gold-foreground/70 uppercase">
              {t("home.stepsTitle")}
            </p>
            <h2 className="mt-3 text-3xl font-bold tracking-tight text-primary sm:text-4xl">{t("home.stepsLead")}</h2>
          </div>

          <ol className="relative mt-14 grid gap-10 sm:grid-cols-3 sm:gap-6">
            {/* Qadamlarni bog'lovchi chiziq (faqat katta ekranda) */}
            <div
              aria-hidden
              className="absolute top-7 right-[16.7%] left-[16.7%] hidden h-px bg-gradient-to-r from-transparent via-gold/60 to-transparent sm:block"
            />
            {steps.map((s) => (
              <li key={s.n} className="relative flex flex-col items-center text-center">
                <span className="relative grid size-14 place-items-center rounded-2xl bg-primary text-xl font-bold text-gold shadow-lg shadow-primary/25 ring-4 ring-background">
                  {s.n}
                </span>
                <p className="mt-5 max-w-[16rem] text-base leading-snug font-medium text-foreground/90">{s.text}</p>
              </li>
            ))}
          </ol>
        </section>
      </main>

      {/* ───────── Footer ───────── */}
      <footer className="bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-4 py-8 sm:flex-row sm:px-6">
          <Logo tone="light" />
          <p className="text-sm text-primary-foreground/60">{t("footer.rights")}</p>
        </div>
      </footer>
    </div>
  );
}
