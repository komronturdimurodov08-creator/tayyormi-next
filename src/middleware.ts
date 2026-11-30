import { NextResponse, type NextRequest } from "next/server";
import { unsealData } from "iron-session";
import { PROTECTED_PREFIXES, ROLE_HOME, SESSION_COOKIE, sessionPassword, type SessionData } from "@/lib/auth/config";

/**
 * Birinchi himoya qatlami: cookie bo'lmasa yoki rol mos kelmasa — darhol yo'naltiradi.
 * Ikkinchi qatlam (bloklanganmi, bazada bormi) — sahifa va action ichidagi requireRole().
 */
export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const rule = PROTECTED_PREFIXES.find((p) => pathname === p.prefix || pathname.startsWith(p.prefix + "/"));

  const raw = req.cookies.get(SESSION_COOKIE)?.value;
  let session: SessionData = {};
  if (raw) {
    try {
      session = await unsealData<SessionData>(raw, { password: sessionPassword() });
    } catch {
      session = {};
    }
  }

  // Kirgan foydalanuvchi login sahifasiga kelsa — o'z paneliga
  if (pathname === "/login" && session.userId && session.role) {
    return NextResponse.redirect(new URL(ROLE_HOME[session.role], req.url));
  }

  if (!rule) return NextResponse.next();

  if (!session.userId || !session.role) {
    const url = new URL("/login", req.url);
    url.searchParams.set("next", pathname);
    return NextResponse.redirect(url);
  }
  if (session.role !== rule.role) {
    return NextResponse.redirect(new URL(ROLE_HOME[session.role], req.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/login", "/admin/:path*", "/teacher/:path*", "/cadet/:path*"],
};
