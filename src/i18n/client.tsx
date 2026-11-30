"use client";

import { createContext, useContext, useMemo } from "react";
import { DEFAULT_LOCALE, makeT, type Locale, type TFunction } from "./core";

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

/** Ildiz layout shu provider bilan o'raladi: klient komponentlar tilni shu yerdan oladi. */
export function I18nProvider({ locale, children }: { locale: Locale; children: React.ReactNode }) {
  return <LocaleContext.Provider value={locale}>{children}</LocaleContext.Provider>;
}

export function useLocale(): Locale {
  return useContext(LocaleContext);
}

/** const t = useT(); t("auth.title") */
export function useT(): TFunction {
  const locale = useContext(LocaleContext);
  return useMemo(() => makeT(locale), [locale]);
}
