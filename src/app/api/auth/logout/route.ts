import { NextResponse, type NextRequest } from "next/server";
import { getSession } from "@/lib/auth/session";

/**
 * Sessiyani o'chirish. Server komponent cookie o'zgartira olmagani uchun
 * eskirgan/bloklangan sessiya shu yerga yo'naltiriladi.
 */
export async function GET(req: NextRequest) {
  const session = await getSession();
  session.destroy();
  const url = new URL("/login", req.url);
  if (req.nextUrl.searchParams.get("expired")) url.searchParams.set("expired", "1");
  return NextResponse.redirect(url);
}
