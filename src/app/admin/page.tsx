import Link from "next/link";
import type { Role } from "@prisma/client";
import {
  ArrowRight,
  CircleCheck,
  GraduationCap,
  KeyRound,
  Plus,
  ShieldBan,
  TriangleAlert,
  UserRound,
  UsersRound,
} from "lucide-react";
import { PageHeader } from "@/components/shell/app-shell";
import { StatCard } from "@/components/shell/stat-card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { structureLabel } from "@/i18n";
import { getT } from "@/i18n/server";
import { cn } from "@/lib/utils";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("roles.ADMIN") };
}

const ROLE_TONE: Record<Role, string> = {
  ADMIN: "bg-primary text-primary-foreground",
  TEACHER: "bg-gold/20 text-gold-foreground",
  CADET: "bg-secondary text-secondary-foreground",
};

function formatDate(d: Date) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getDate())}.${p(d.getMonth() + 1)}.${d.getFullYear()}`;
}

/** Bir xil ko'rinishdagi blok: sarlavha qatori + kontent. */
function Panel({
  title,
  action,
  children,
  className,
}: {
  title: string;
  action?: { href: string; label: string };
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-2xl border bg-card shadow-xs", className)}>
      <div className="flex items-center justify-between gap-3 border-b px-5 py-4">
        <h2 className="text-[15px] font-semibold">{title}</h2>
        {action && (
          <Link
            href={action.href}
            className="group inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
          >
            {action.label}
            <ArrowRight className="size-3.5 transition-transform group-hover:translate-x-0.5" />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}

export default async function AdminHome() {
  const admin = await requireRole("ADMIN");
  const t = await getT();
  const where = { structureId: admin.structureId };
  const [teachers, cadets, groupCount, blocked, noGroup, pendingPassword, recent, groups] = await Promise.all([
    db.user.count({ where: { ...where, role: "TEACHER" } }),
    db.user.count({ where: { ...where, role: "CADET" } }),
    db.group.count({ where }),
    db.user.count({ where: { ...where, isBlocked: true } }),
    db.user.count({ where: { ...where, role: "CADET", groupId: null } }),
    db.user.count({ where: { ...where, role: { not: "ADMIN" }, mustChangePassword: true } }),
    db.user.findMany({
      where,
      orderBy: { createdAt: "desc" },
      take: 6,
      select: { id: true, fullName: true, login: true, role: true, isBlocked: true, mustChangePassword: true, createdAt: true },
    }),
    db.group.findMany({
      where,
      orderBy: { name: "asc" },
      select: { id: true, name: true, _count: { select: { users: true } } },
    }),
  ]);

  // Diqqat talab qiladigan holatlar
  const attention = [
    noGroup > 0 && { text: t("{n} ta kursant guruhga biriktirilmagan", { n: noGroup }), href: "/admin/groups", icon: UsersRound },
    pendingPassword > 0 && {
      text: t("{n} ta akkaunt hali parolni almashtirmagan", { n: pendingPassword }),
      href: "/admin/users",
      icon: KeyRound,
    },
    blocked > 0 && { text: t("{n} ta akkaunt bloklangan", { n: blocked }), href: "/admin/users", icon: ShieldBan },
  ].filter(Boolean) as { text: string; href: string; icon: typeof UsersRound }[];

  const maxMembers = Math.max(1, ...groups.map((g) => g._count.users));

  return (
    <>
      <PageHeader
        title={t("Umumiy ko'rinish")}
        description={`${structureLabel(t, admin.structure.code, admin.structure.name)} — ${t("akkauntlar va guruhlar")}`}
        actions={
          <>
            <Button asChild variant="outline">
              <Link href="/admin/groups">
                <UsersRound />
                {t("Guruh yaratish")}
              </Link>
            </Button>
            <Button asChild>
              <Link href="/admin/users?new=1">
                <Plus />
                {t("Foydalanuvchi qo'shish")}
              </Link>
            </Button>
          </>
        }
      />

      {/* Ko'rsatkichlar */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <StatCard icon={UserRound} label={t("O'qituvchilar")} value={teachers} href="/admin/users?role=TEACHER" />
        <StatCard
          icon={GraduationCap}
          label={t("Kursantlar")}
          value={cadets}
          href="/admin/users?role=CADET"
          hint={noGroup ? t("{n} tasi guruhsiz", { n: noGroup }) : t("Hammasi guruhda")}
          hintTone={noGroup ? "warn" : "ok"}
        />
        <StatCard icon={UsersRound} label={t("Guruhlar")} value={groupCount} tone="gold" href="/admin/groups" />
        <StatCard
          icon={ShieldBan}
          label={t("Bloklangan")}
          value={blocked}
          tone={blocked ? "danger" : "muted"}
          hint={blocked ? t("Tizimga kira olmaydi") : t("Bloklangan akkaunt yo'q")}
          hintTone={blocked ? "warn" : "ok"}
        />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-3">
        {/* So'nggi foydalanuvchilar */}
        <Panel title={t("So'nggi qo'shilgan foydalanuvchilar")} action={{ href: "/admin/users", label: t("Barchasi") }} className="xl:col-span-2">
          {recent.length === 0 ? (
            <p className="px-5 py-12 text-center text-sm text-muted-foreground">{t("Hali foydalanuvchi yo'q")}</p>
          ) : (
            <ul className="divide-y">
              {recent.map((u) => (
                <li key={u.id} className="flex items-center gap-4 px-5 py-3.5">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-muted text-sm font-semibold text-primary">
                    {u.fullName
                      .split(/\s+/)
                      .slice(0, 2)
                      .map((p) => p[0])
                      .join("")
                      .toUpperCase()}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{u.fullName}</p>
                    <p className="truncate font-mono text-xs text-muted-foreground">{u.login}</p>
                  </div>
                  <span className={cn("hidden rounded-md px-2 py-0.5 text-xs font-semibold sm:inline", ROLE_TONE[u.role])}>
                    {t(`roles.${u.role}`)}
                  </span>
                  <span className="hidden w-24 shrink-0 text-right sm:block">
                    {u.isBlocked ? (
                      <Badge variant="destructive">{t("Bloklangan")}</Badge>
                    ) : u.mustChangePassword ? (
                      <Badge variant="outline">{t("Yangi")}</Badge>
                    ) : (
                      <Badge variant="secondary" className="bg-ready-green/15 text-ready-green">
                        {t("Faol")}
                      </Badge>
                    )}
                  </span>
                  <span className="hidden w-24 shrink-0 text-right text-xs text-muted-foreground tabular-nums md:block">
                    {formatDate(u.createdAt)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="space-y-6">
          {/* Diqqat */}
          <Panel title={t("Diqqat talab qiladi")}>
            {attention.length === 0 ? (
              <div className="flex items-center gap-3 px-5 py-5">
                <span className="grid size-9 shrink-0 place-items-center rounded-full bg-ready-green/15 text-ready-green">
                  <CircleCheck className="size-5" />
                </span>
                <p className="text-sm text-muted-foreground">{t("Hammasi joyida. Hal qilinadigan masala yo'q.")}</p>
              </div>
            ) : (
              <ul className="divide-y">
                {attention.map((a) => (
                  <li key={a.text}>
                    <Link href={a.href} className="group flex items-center gap-3 px-5 py-3.5 transition hover:bg-muted/50">
                      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-ready-yellow/20 text-gold-foreground">
                        <TriangleAlert className="size-4" />
                      </span>
                      <span className="flex-1 text-sm leading-snug">{a.text}</span>
                      <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          {/* Guruhlar */}
          <Panel title={t("Guruhlar")} action={{ href: "/admin/groups", label: t("Boshqarish") }}>
            {groups.length === 0 ? (
              <p className="px-5 py-8 text-center text-sm text-muted-foreground">{t("Hali guruh yo'q")}</p>
            ) : (
              <ul className="space-y-4 px-5 py-4">
                {groups.map((g) => (
                  <li key={g.id}>
                    <div className="flex items-baseline justify-between text-sm">
                      <span className="font-medium">{g.name}</span>
                      <span className="text-xs text-muted-foreground tabular-nums">{t("{n} kursant", { n: g._count.users })}</span>
                    </div>
                    <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-muted">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-primary to-primary/70"
                        style={{ width: `${Math.max(6, (g._count.users / maxMembers) * 100)}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}
