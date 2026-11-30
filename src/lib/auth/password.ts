import "server-only";
import bcrypt from "bcryptjs";
import { randomInt } from "node:crypto";
import { z } from "zod";

export const hashPassword = (plain: string) => bcrypt.hash(plain, 10);
export const verifyPassword = (plain: string, hash: string) => bcrypt.compare(plain, hash);

/** Parol qoidasi: kamida 8 belgi, kamida bitta harf va bitta raqam. */
export const passwordSchema = z
  .string()
  .min(8, "Kamida 8 belgi")
  .max(72, "Juda uzun")
  .regex(/[A-Za-z]/, "Kamida bitta harf")
  .regex(/\d/, "Kamida bitta raqam");

/** O'qish va aytib berish oson vaqtinchalik parol, masalan: Tm-4821-kx */
export function generateTempPassword() {
  const letters = "abcdefghjkmnpqrstuvwxyz"; // l, i, o yo'q — chalkashmasin
  const pick = () => letters[randomInt(letters.length)];
  return `Tm-${randomInt(1000, 10000)}-${pick()}${pick()}`;
}
