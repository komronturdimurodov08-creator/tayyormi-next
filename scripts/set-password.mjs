// Ishlatish: node scripts/set-password.mjs <login> <yangi_parol>
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const [login, password, newLogin] = process.argv.slice(2);
if (!login || !password) {
  console.error("Ishlatish: node scripts/set-password.mjs <login> <yangi_parol> [yangi_login]");
  process.exit(1);
}

const db = new PrismaClient();
try {
  const passwordHash = await bcrypt.hash(password, 10);
  const r = await db.user.updateMany({
    where: { login },
    data: { passwordHash, mustChangePassword: false, ...(newLogin ? { login: newLogin } : {}) },
  });
  console.log(
    r.count
      ? `"${login}" yangilandi${newLogin ? ` (yangi login: "${newLogin}")` : ""}.`
      : `"${login}" login topilmadi.`,
  );
} finally {
  await db.$disconnect();
}
