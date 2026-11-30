// Namuna dars jadvali (prototip asosida).
// Ishlatish: node --env-file=.env scripts/seed-schedule.mjs [guruh_nomi] [--force]
//   guruh_nomi berilmasa — darsi yo'q barcha guruhlarga kiritiladi.
//   --force — guruhning mavjud jadvalini o'chirib, qaytadan kiritadi.
import { PrismaClient } from "@prisma/client";

const args = process.argv.slice(2);
const force = args.includes("--force");
const groupName = args.find((a) => !a.startsWith("--"));

// [kun (1=dush), para, nomi, turi, xona]
const WEEK = [
  [1, 1, "Bojxona huquqi", "LECTURE", "305"],
  [1, 2, "Bojxona ishini tashkil etish", "PRACTICE", "212"],
  [1, 3, "TIF tovar nomenklaturasi", "PRACTICE", "118"],
  [1, 4, "Jismoniy tayyorgarlik", "OTHER", "Sport zali"],

  [2, 1, "TIF tovar nomenklaturasi", "PRACTICE", "118"],
  [2, 2, "Bojxona huquqi", "LECTURE", "214"],
  [2, 3, "Ma'muriy huquq", "SEMINAR", "201"],

  [3, 1, "Ma'muriy huquq", "LECTURE", "201"],
  [3, 2, "Bojxona statistikasi", "PRACTICE", "Kompyuter xonasi"],
  [3, 3, "Bojxona ishini tashkil etish", "LECTURE", "212"],
  [3, 4, "Jismoniy tayyorgarlik", "OTHER", "Sport zali"],

  [4, 1, "Bojxona huquqi", "SEMINAR", "305"],
  [4, 2, "TIF tovar nomenklaturasi", "LECTURE", "118"],
  [4, 3, "Ingliz tili", "PRACTICE", "410"],

  [5, 1, "Ingliz tili", "PRACTICE", "410"],
  [5, 2, "Bojxona ishini tashkil etish", "PRACTICE", "212"],
  [5, 3, "Bojxona statistikasi", "SEMINAR", "215"],
  [5, 4, "Saf tayyorgarligi", "OTHER", "Plats"],

  [6, 1, "Ma'muriy huquq", "SEMINAR", "201"],
];

// Bir martalik o'zgarishlar: bugundan boshlab shu kunning eng yaqin sanasiga qo'yiladi.
const CHANGES = [
  { weekday: 2, slot: 2, title: "Bojxona huquqi", kind: "LECTURE", room: "305", note: "305-xonaga ko'chirildi" },
  { weekday: 4, slot: 3, title: "Ingliz tili", kind: "PRACTICE", room: "410", note: "O'qituvchi malaka oshirishda", isCancelled: true },
  { weekday: 5, slot: 4, title: "Saf tayyorgarligi", kind: "OTHER", room: "Plats", note: "Forma: dala kiyimi" },
];

/** Bugundan boshlab berilgan hafta kunining eng yaqin sanasi (UTC yarim tun, @db.Date uchun). */
function nextDate(weekday) {
  const now = new Date();
  const wd = ((now.getDay() + 6) % 7) + 1;
  const add = (weekday - wd + 7) % 7;
  return new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate() + add));
}

const db = new PrismaClient();
try {
  const groups = await db.group.findMany({
    where: groupName ? { name: groupName } : {},
    include: { _count: { select: { lessons: true } } },
  });
  if (!groups.length) {
    console.log(groupName ? `"${groupName}" guruhi topilmadi.` : "Guruh yo'q.");
  }

  for (const g of groups) {
    if (g._count.lessons && !force) {
      console.log(`${g.name}: jadval allaqachon bor (${g._count.lessons} ta dars) — o'tkazib yuborildi. Almashtirish uchun --force.`);
      continue;
    }
    const subjects = await db.subject.findMany({ where: { structureId: g.structureId }, select: { id: true, name: true } });
    const subjectId = (title) => subjects.find((s) => s.name.toLowerCase() === title.toLowerCase())?.id ?? null;

    await db.$transaction([
      db.lesson.deleteMany({ where: { groupId: g.id } }),
      db.lesson.createMany({
        data: WEEK.map(([weekday, slot, title, kind, room]) => ({
          groupId: g.id,
          subjectId: subjectId(title),
          title,
          kind,
          room,
          weekday,
          slot,
        })),
      }),
      db.lesson.createMany({
        data: CHANGES.map((c) => ({
          groupId: g.id,
          subjectId: subjectId(c.title),
          title: c.title,
          kind: c.kind,
          room: c.room,
          weekday: c.weekday,
          slot: c.slot,
          date: nextDate(c.weekday),
          isChanged: true,
          isCancelled: c.isCancelled ?? false,
          note: c.note,
        })),
      }),
    ]);
    console.log(`${g.name}: ${WEEK.length} ta haftalik dars va ${CHANGES.length} ta o'zgarish kiritildi.`);
  }
} finally {
  await db.$disconnect();
}
