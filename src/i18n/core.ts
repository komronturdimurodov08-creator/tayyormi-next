import uz from "./uz.json";
import ru from "./ru.json";
import en from "./en.json";
import { PHRASES } from "./phrases";

/**
 * Ko'p tilli matnlar (uz / ru / en).
 *
 * t(kalit) ikki xil kalitni qabul qiladi:
 *  1) nuqtali yo'l:      t("auth.title")           — uz.json / ru.json / en.json daraxtidan;
 *  2) matnning o'zi (uz): t("Foydalanuvchi qo'shish") — phrases/ papkasidagi ru/en tarjimalaridan.
 * Tarjima topilmasa o'zbekcha matn ko'rinadi (sahifa hech qachon bo'sh qolmaydi).
 * O'zgaruvchilar: t("{n} ta kursant", { n: 3 }).
 */
export const LOCALES = [
  { code: "uz", label: "O'zbekcha", short: "UZ" },
  { code: "ru", label: "Русский", short: "RU" },
  { code: "en", label: "English", short: "EN" },
] as const;

export type Locale = (typeof LOCALES)[number]["code"];
export const DEFAULT_LOCALE: Locale = "uz";
/** Sana va raqamlarni formatlash uchun (toLocaleDateString). */
export const INTL_LOCALE: Record<Locale, string> = { uz: "uz-UZ", ru: "ru-RU", en: "en-GB" };
export const LOCALE_COOKIE = "lang";

export function isLocale(v: unknown): v is Locale {
  return LOCALES.some((l) => l.code === v);
}

type Node = string | { [key: string]: Node };
const dicts = { uz, ru, en } as unknown as Record<Locale, Node>;

function lookup(root: Node | undefined, key: string): string | undefined {
  const value = key.split(".").reduce<Node | undefined>(
    (node, part) => (node && typeof node === "object" ? node[part] : undefined),
    root,
  );
  return typeof value === "string" ? value : undefined;
}

export type TFunction = (key: string, vars?: Record<string, string | number>) => string;

export function translate(locale: Locale, key: string, vars?: Record<string, string | number>): string {
  const phrase = locale === "uz" ? undefined : PHRASES[locale][key];
  const value = phrase ?? lookup(dicts[locale], key) ?? lookup(dicts.uz, key) ?? key;
  return vars ? value.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? `{${k}}`)) : value;
}

export function makeT(locale: Locale): TFunction {
  return (key, vars) => translate(locale, key, vars);
}

/** Tuzilma nomi: tarjima bo'lsa shuni, bo'lmasa bazadagi nomni qaytaradi. */
export function structureLabel(t: TFunction, code: string, fallback: string): string {
  const key = `structures.${code}`;
  const v = t(key);
  return v === key ? fallback : v;
}
