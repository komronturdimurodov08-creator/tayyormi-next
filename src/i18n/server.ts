import "server-only";
import { cookies } from "next/headers";
import { DEFAULT_LOCALE, LOCALE_COOKIE, isLocale, makeT, type Locale, type TFunction } from "./core";

/** Joriy so'rov tili (cookie «lang»). Server komponent va action'larda ishlatiladi. */
export async function getLocale(): Promise<Locale> {
  const v = (await cookies()).get(LOCALE_COOKIE)?.value;
  return isLocale(v) ? v : DEFAULT_LOCALE;
}

/** const t = await getT(); t("auth.title") */
export async function getT(): Promise<TFunction> {
  return makeT(await getLocale());
}
