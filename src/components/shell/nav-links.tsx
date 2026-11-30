"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { toast } from "sonner";
import {
  BookOpen,
  Bot,
  CalendarDays,
  House,
  Library,
  Video,
  UserRound,
  ChartColumn,
  CircleCheckBig,
  FileText,
  LayoutDashboard,
  Scale,
  Users,
  UsersRound,
  type LucideIcon,
} from "lucide-react";
import { useT } from "@/i18n/client";
import { cn } from "@/lib/utils";
import type { NavItem } from "./nav";

const ICONS: Record<string, LucideIcon> = {
  dashboard: LayoutDashboard,
  users: Users,
  groups: UsersRound,
  book: BookOpen,
  file: FileText,
  scale: Scale,
  check: CircleCheckBig,
  chart: ChartColumn,
  home: House,
  calendar: CalendarDays,
  bot: Bot,
  library: Library,
  video: Video,
  user: UserRound,
};

/** Menyu havolalari. orientation="row" — mobil uchun gorizontal lenta. */
export function NavLinks({ items, orientation = "column" }: { items: NavItem[]; orientation?: "column" | "row" }) {
  const pathname = usePathname();
  const t = useT();
  // Eng uzun mos keladigan href faol hisoblanadi (/admin va /admin/users chalkashmasin)
  const active = items
    .filter((i) => pathname === i.href || pathname.startsWith(i.href + "/"))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;

  return (
    <nav className={cn(orientation === "row" ? "flex gap-1 overflow-x-auto" : "flex flex-col gap-1")}>
      {items.map((item) => {
        const Icon = ICONS[item.icon] ?? LayoutDashboard;
        const isActive = item.href === active;
        const cls = cn(
          "relative flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition",
          isActive
            ? "bg-white/10 text-white"
            : "text-primary-foreground/70 hover:bg-white/5 hover:text-white",
          // Faol bo'limning chap chetidagi oltin chiziq (faqat tik menyuda)
          isActive &&
            orientation === "column" &&
            "before:absolute before:top-2 before:bottom-2 before:left-0 before:w-[3px] before:rounded-full before:bg-gold",
          item.soon && "opacity-60",
        );
        const content = (
          <>
            <Icon className={cn("size-[18px]", isActive && "text-gold")} />
            <span className="truncate whitespace-nowrap">{t(item.label)}</span>
            {item.soon && orientation === "column" && (
              <span className="ml-auto shrink-0 rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-semibold whitespace-nowrap">
                {t("tez orada")}
              </span>
            )}
          </>
        );
        return item.soon ? (
          <button
            key={item.href}
            type="button"
            className={cls}
            onClick={() => toast.info(t("Bu bo'lim keyingi bosqichda qo'shiladi"))}
          >
            {content}
          </button>
        ) : (
          <Link key={item.href} href={item.href} className={cls} aria-current={isActive ? "page" : undefined}>
            {content}
          </Link>
        );
      })}
    </nav>
  );
}
