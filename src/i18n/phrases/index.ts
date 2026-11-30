import { shell } from "./shell";
import { admin } from "./admin";
import { teacher } from "./teacher";
import { cadet } from "./cadet";

/** Matn-iboralar tarjimalari (kalit — o'zbekcha matnning o'zi). uz uchun tarjima kerak emas. */
export type PhraseSet = { ru: Record<string, string>; en: Record<string, string> };

const sets: PhraseSet[] = [shell, admin, teacher, cadet];

export const PHRASES: { ru: Record<string, string>; en: Record<string, string> } = {
  ru: Object.assign({}, ...sets.map((s) => s.ru)),
  en: Object.assign({}, ...sets.map((s) => s.en)),
};
