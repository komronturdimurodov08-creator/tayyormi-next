import type { Role } from "@prisma/client";

/**
 * Autentifikatsiya sozlamalari. Bu fayl Edge (middleware) va Node muhitida ham ishlaydi,
 * shuning uchun bu yerda Prisma yoki bcrypt import qilinmaydi.
 */

export type SessionData = {
  userId?: string;
  role?: Role;
  structureCode?: string;
};

export const SESSION_COOKIE = "tayyormi_session";

export function sessionPassword() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error("SESSION_SECRET .env faylida kamida 32 belgi bo'lishi kerak");
  }
  return secret;
}

export const sessionOptions = {
  cookieName: SESSION_COOKIE,
  get password() {
    return sessionPassword();
  },
  ttl: 60 * 60 * 12, // 12 soat
  cookieOptions: {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
  },
};

/** Har rolning bosh sahifasi. */
export const ROLE_HOME: Record<Role, string> = {
  ADMIN: "/admin",
  TEACHER: "/teacher",
  CADET: "/cadet",
};

/** Qaysi URL prefiksi qaysi rolga tegishli. */
export const PROTECTED_PREFIXES: { prefix: string; role: Role }[] = [
  { prefix: "/admin", role: "ADMIN" },
  { prefix: "/teacher", role: "TEACHER" },
  { prefix: "/cadet", role: "CADET" },
];
