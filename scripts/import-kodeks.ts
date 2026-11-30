// Ishlatish: npx tsx scripts/import-kodeks.ts  (data/bojxona-kodeksi.json -> baza)
import { readFileSync } from "node:fs";
import { PrismaClient } from "@prisma/client";
import { importLegalDocument } from "../src/lib/legal/import";

async function main() {
  const db = new PrismaClient();
  try {
    const structure = await db.structure.findUniqueOrThrow({ where: { code: "customs" } });
    const json = JSON.parse(readFileSync("data/bojxona-kodeksi.json", "utf8"));
    console.log(await importLegalDocument(db, structure.id, json));
    console.log("Bazada haqiqiy moddalar:", await db.legalArticle.count({ where: { isPlaceholder: false } }));
  } finally {
    await db.$disconnect();
  }
}
main();
