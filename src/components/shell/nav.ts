import type { Role } from "@prisma/client";

/** Rollar bo'yicha menyu. icon — nav-links.tsx dagi ICONS kaliti. */
export type NavItem = { href: string; label: string; icon: string; soon?: boolean };

export const NAV: Record<Role, NavItem[]> = {
  ADMIN: [
    { href: "/admin", label: "Umumiy ko'rinish", icon: "dashboard" },
    { href: "/admin/users", label: "Foydalanuvchilar", icon: "users" },
    { href: "/admin/groups", label: "Guruhlar", icon: "groups" },
    { href: "/admin/schedule", label: "Dars jadvali", icon: "calendar" },
  ],
  TEACHER: [
    { href: "/teacher", label: "Bosh sahifa", icon: "dashboard" },
    { href: "/teacher/subjects", label: "Fanlar va mavzular", icon: "book" },
    { href: "/teacher/materials", label: "Materiallar", icon: "file" },
    { href: "/teacher/laws", label: "Normativ hujjatlar", icon: "scale" },
    { href: "/teacher/videos", label: "Modda videolari", icon: "video" },
    { href: "/teacher/review", label: "Tasdiqlash", icon: "check", soon: true },
    { href: "/teacher/stats", label: "Guruh statistikasi", icon: "chart", soon: true },
  ],
  CADET: [
    { href: "/cadet", label: "Bosh sahifa", icon: "home" },
    { href: "/cadet/schedule", label: "Dars jadvali", icon: "calendar" },
    { href: "/cadet/professor", label: "Professor AI", icon: "bot" },
    { href: "/cadet/library", label: "Jonli kutubxona", icon: "library" },
    { href: "/cadet/exam", label: "Imtihonga tayyorgarlik", icon: "check" },
    { href: "/cadet/stats", label: "Statistika", icon: "chart" },
    { href: "/cadet/profile", label: "Mening profilim", icon: "user" },
  ],
};
