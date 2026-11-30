import Image from "next/image";
import Link from "next/link";
import { CalendarDays, ChevronRight, KeyRound, LogOut } from "lucide-react";
import { logoutAction } from "@/app/login/actions";
import { Logo } from "@/components/brand/logo";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { ROLE_HOME } from "@/lib/auth/config";
import type { CurrentUser } from "@/lib/auth/session";
import { courseOf } from "@/lib/groups";
import { structureLabel, type TFunction } from "@/i18n";
import { getLocale, getT } from "@/i18n/server";
import { NAV } from "./nav";
import { NavLinks } from "./nav-links";

function today(t: TFunction, locale: string) {
  const d = new Date();
  const month = t(`months.${d.getMonth()}`);
  if (locale === "en") return `${month} ${d.getDate()}, ${d.getFullYear()}`;
  if (locale === "ru") return `${d.getDate()} ${month} ${d.getFullYear()}`;
  return `${d.getDate()}-${month}, ${d.getFullYear()}`;
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

const ICON_BTN =
  "inline-flex h-9 items-center justify-center gap-2 rounded-lg bg-white/[0.06] text-xs font-medium text-primary-foreground/80 ring-1 ring-white/10 transition hover:bg-white/10 hover:text-white";

/** Barcha panellar (admin, o'qituvchi, kursant) uchun umumiy karkas: chapda menyu, o'ngda kontent. */
export async function AppShell({ user, children }: { user: CurrentUser; children: React.ReactNode }) {
  const t = await getT();
  const locale = await getLocale();
  const items = NAV[user.role];
  const structureName = structureLabel(t, user.structure.code, user.structure.name);
  const course = user.role === "CADET" && user.group ? courseOf(user.group.name) : null;
  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[17rem_minmax(0,1fr)]">
      {/* ───────── Yon menyu (desktop) ───────── */}
      <aside className="relative isolate hidden overflow-hidden bg-gradient-to-b from-primary to-[oklch(0.26_0.08_262)] text-primary-foreground lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col">
        <div className="bg-grid absolute inset-0 -z-10 opacity-[0.04]" />

        <div className="flex h-20 shrink-0 items-center border-b border-white/10 px-5">
          <Logo tone="light" tagline={false} href={ROLE_HOME[user.role]} />
        </div>

        <div className="flex-1 overflow-y-auto px-3 py-5">
          {/* Tuzilma */}
          <div className="mb-6 flex items-center gap-3 rounded-xl bg-white/[0.05] p-3 ring-1 ring-white/10">
            <Image
              src={`/emblems/${user.structure.code}.png`}
              alt=""
              width={80}
              height={80}
              className="size-10 shrink-0 object-contain drop-shadow-md"
            />
            <div className="min-w-0">
              <p className="text-[10px] font-semibold tracking-[0.18em] text-primary-foreground/50 uppercase">{t("Tuzilma")}</p>
              <p className="truncate text-sm leading-snug font-semibold">{structureName}</p>
            </div>
          </div>

          <p className="px-3 pb-2 text-[10px] font-semibold tracking-[0.18em] text-primary-foreground/50 uppercase">
            {t("Menyu")}
          </p>
          <NavLinks items={items} />
        </div>

        {/* Foydalanuvchi */}
        <div className="shrink-0 border-t border-white/10 p-3">
          <div className="rounded-xl bg-white/[0.05] p-3 ring-1 ring-white/10">
            <div className="flex items-center gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gold text-sm font-bold text-gold-foreground">
                {initials(user.fullName)}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm leading-tight font-semibold" title={user.fullName}>
                  {user.fullName}
                </p>
                <p className="mt-0.5 truncate text-xs text-gold">
                  {t(`roles.${user.role}`)}
                  {user.group ? ` · ${user.group.name}` : ""}
                  {course ? ` · ${t("{c}-kurs", { c: course.course })}` : ""}
                </p>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <Link href="/change-password" className={ICON_BTN}>
                <KeyRound className="size-3.5" />
                {t("Parol")}
              </Link>
              <form action={logoutAction} className="contents">
                <button type="submit" className={ICON_BTN}>
                  <LogOut className="size-3.5" />
                  {t("auth.logout")}
                </button>
              </form>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        {/* ───────── Yuqori panel ───────── */}
        <header className="sticky top-0 z-20 border-b bg-card/90 backdrop-blur-md">
          <div className="flex h-16 items-center justify-between gap-3 px-4 sm:px-8 lg:px-10">
            <div className="flex items-center gap-2 lg:hidden">
              <Logo href={ROLE_HOME[user.role]} className="[&>span:first-child]:size-9" />
            </div>
            <nav aria-label={t("Joylashuv")} className="hidden items-center gap-1.5 text-sm lg:flex">
              <span className="text-muted-foreground">{structureName}</span>
              <ChevronRight className="size-3.5 text-muted-foreground/60" />
              <span className="font-semibold text-foreground">{t(`roles.${user.role}`)}</span>
            </nav>

            <div className="flex items-center gap-2 sm:gap-3">
              <span className="hidden items-center gap-2 text-sm text-muted-foreground xl:inline-flex">
                <CalendarDays className="size-4" />
                {today(t, locale)}
              </span>
              <span aria-hidden className="hidden h-5 w-px bg-border xl:block" />
              <LanguageSwitcher />
              <div className="flex items-center gap-2 lg:hidden">
                <Link
                  href="/change-password"
                  aria-label={t("Parolni almashtirish")}
                  className="grid size-9 place-items-center rounded-lg border text-muted-foreground hover:bg-muted"
                >
                  <KeyRound className="size-4" />
                </Link>
                <form action={logoutAction}>
                  <button
                    type="submit"
                    aria-label={t("auth.logout")}
                    className="grid size-9 place-items-center rounded-lg border text-muted-foreground hover:bg-muted"
                  >
                    <LogOut className="size-4" />
                  </button>
                </form>
              </div>
            </div>
          </div>
          {/* Mobil menyu */}
          <div className="bg-primary px-2 py-2 lg:hidden">
            <NavLinks items={items} orientation="row" />
          </div>
        </header>

        <main className="relative isolate flex-1 px-4 py-8 sm:px-8 lg:px-10 lg:py-10">
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}

/** Sahifa sarlavhasi — barcha panellarda bir xil ko'rinish uchun. */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-primary sm:text-[1.75rem] sm:leading-9">{title}</h1>
        {description && <p className="mt-1 text-sm text-muted-foreground sm:text-base">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
