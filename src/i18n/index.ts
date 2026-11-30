/**
 * Umumiy (server+klient) qism. Server: "@/i18n/server" (getT, getLocale),
 * klient: "@/i18n/client" (useT, useLocale, I18nProvider).
 */
export { LOCALES, DEFAULT_LOCALE, INTL_LOCALE, LOCALE_COOKIE, isLocale, makeT, translate, structureLabel } from "./core";
export type { Locale, TFunction } from "./core";
