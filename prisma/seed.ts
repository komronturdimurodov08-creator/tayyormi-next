/**
 * Demo uchun seed. Ishga tushirish: npm run db:seed
 *
 * Qayta ishga tushirsa xavfsiz (idempotent): mavjud yozuvlar yangilanadi,
 * demo urinishlar faqat birinchi kursantda urinish bo'lmasa yaratiladi.
 *
 * Muhim: qonun matnlari bu yerda YOZILMAYDI. Ular data/bojxona-kodeksi.json'dan olinadi.
 * Demo savollar «[DEMO]» belgisi bilan, faqat dashboard ranglarini ko'rsatish uchun.
 */
import { readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { PrismaClient, ControlKind, Role } from "@prisma/client";
import bcrypt from "bcryptjs";
import { importLegalDocument } from "../src/lib/legal/import";
import { STRUCTURES } from "../src/lib/structures";

const db = new PrismaClient();
const DAY = 24 * 60 * 60 * 1000;

function env(name: string, fallback: string) {
  return process.env[name]?.trim() || fallback;
}

function daysFromToday(n: number) {
  const d = new Date();
  d.setUTCHours(0, 0, 0, 0);
  return new Date(d.getTime() + n * DAY);
}


// O'quv reja: 8 ta mavzu. Taxmin: haqiqiy reja o'qituvchi panelida tahrirlanadi.
const TOPICS: { title: string; control: ControlKind }[] = [
  { title: "Bojxona ishining asoslari", control: "ORALIQ_1" },
  { title: "Bojxona organlari tizimi", control: "ORALIQ_1" },
  { title: "Bojxona chegarasi orqali tovarlarni olib o'tish", control: "ORALIQ_1" },
  { title: "Bojxona deklaratsiyalash", control: "ORALIQ_1" },
  { title: "Bojxona to'lovlari", control: "ORALIQ_2" },
  { title: "Bojxona rejimlari", control: "ORALIQ_2" },
  { title: "Bojxona nazorati", control: "YAKUNIY" },
  { title: "Kontrabanda va bojxona huquqbuzarliklari", control: "YAKUNIY" },
];

// Birinchi kursant uchun mavzular bo'yicha demo to'g'ri javob ulushi (null — hali yechilmagan)
const DEMO_ACCURACY = [0.9, 0.85, 0.6, 0.4, 0.7, null, null, null];

async function main() {
  // 1. Tuzilmalar
  for (const s of STRUCTURES) {
    await db.structure.upsert({ where: { code: s.code }, update: { ...s }, create: { ...s } });
  }
  const customs = await db.structure.findUniqueOrThrow({ where: { code: "customs" } });

  // 2. Guruhlar. Nom qoidasi: oxirgi 2 raqam — qabul yili (25 = 2025), qarang: src/lib/groups.ts
  for (const name of ["BH-125", "BI-225", "BI-325", "BI-425", "BI-525", "BI-625"]) {
    await db.group.upsert({
      where: { structureId_name: { structureId: customs.id, name } },
      update: {},
      create: { structureId: customs.id, name },
    });
  }
  // Demo kursantlar BI-225 guruhida
  const group = await db.group.findUniqueOrThrow({ where: { structureId_name: { structureId: customs.id, name: "BI-225" } } });

  // 3. Foydalanuvchilar (F.I.Sh. — fiktiv)
  const hash = (p: string) => bcrypt.hash(p, 10);
  const users: { login: string; fullName: string; role: Role; password: string; groupId?: string }[] = [
    { login: env("SEED_ADMIN_LOGIN", "admin"), fullName: "Tizim administratori", role: "ADMIN", password: env("SEED_ADMIN_PASSWORD", "Admin123!") },
    { login: "teacher", fullName: "Karimov Sardor Aliyevich", role: "TEACHER", password: env("SEED_TEACHER_PASSWORD", "Teacher123!") },
    { login: "kursant1", fullName: "Toshmatov Bekzod", role: "CADET", password: env("SEED_CADET_PASSWORD", "Kursant123!"), groupId: group.id },
    { login: "kursant2", fullName: "Rahimova Dilnoza", role: "CADET", password: env("SEED_CADET_PASSWORD", "Kursant123!"), groupId: group.id },
    { login: "kursant3", fullName: "Yusupov Jasur", role: "CADET", password: env("SEED_CADET_PASSWORD", "Kursant123!"), groupId: group.id },
  ];
  for (const u of users) {
    const data = {
      fullName: u.fullName,
      role: u.role,
      structureId: customs.id,
      groupId: u.groupId ?? null,
      passwordHash: await hash(u.password),
      mustChangePassword: false, // demo akkauntlar uchun
    };
    await db.user.upsert({ where: { login: u.login }, update: data, create: { login: u.login, ...data } });
  }
  const teacher = await db.user.findUniqueOrThrow({ where: { login: "teacher" } });
  const cadet1 = await db.user.findUniqueOrThrow({ where: { login: "kursant1" } });

  // 4. Fan, mavzular, nazorat sanalari
  const subjectName = env("SEED_SUBJECT_NAME", "Bojxona huquqi");
  const subject =
    (await db.subject.findFirst({ where: { structureId: customs.id, name: subjectName } })) ??
    (await db.subject.create({ data: { structureId: customs.id, name: subjectName, createdById: teacher.id } }));

  const topics = [];
  for (const [i, t] of TOPICS.entries()) {
    topics.push(
      await db.topic.upsert({
        where: { subjectId_order: { subjectId: subject.id, order: i + 1 } },
        update: { title: t.title, controlKind: t.control },
        create: { subjectId: subject.id, order: i + 1, title: t.title, controlKind: t.control },
      }),
    );
  }

  const controls: [ControlKind, number][] = [
    ["ORALIQ_1", 9], // talab: 1-oraliq bugundan 9 kun keyin
    ["ORALIQ_2", 40],
    ["YAKUNIY", 75],
  ];
  for (const [kind, days] of controls) {
    await db.controlEvent.upsert({
      where: { subjectId_kind: { subjectId: subject.id, kind } },
      update: { date: daysFromToday(days) },
      create: { subjectId: subject.id, kind, date: daysFromToday(days) },
    });
  }

  // 5. Bojxona kodeksi — JSON fayldan
  const codexPath = path.join(process.cwd(), "data", "bojxona-kodeksi.json");
  const codexJson = existsSync(codexPath)
    ? JSON.parse(readFileSync(codexPath, "utf8"))
    : { hujjat: "O'zbekiston Respublikasining Bojxona kodeksi", manba_url: "https://lex.uz/", moddalar: [] };
  const imported = await importLegalDocument(db, customs.id, codexJson, { placeholderIfEmpty: true });

  // 6. Demo urinishlar (faqat bir marta)
  const hasAttempts = await db.attempt.count({ where: { userId: cadet1.id } });
  if (hasAttempts === 0) {
    await createDemoProgress(cadet1.id, subject.id, topics);
  }

  console.log("✔ Seed tayyor:", {
    tuzilmalar: STRUCTURES.length,
    foydalanuvchilar: users.map((u) => u.login),
    fan: subjectName,
    mavzular: topics.length,
    kodeks: imported,
    demoUrinishlar: hasAttempts === 0 ? "yaratildi" : "avvaldan bor",
  });
}

/**
 * Har mavzu uchun 1 ta demo material bo'lagi va 10 ta «[DEMO]» savol yaratadi,
 * so'ng kursant1 uchun shu savollarga javoblar (DEMO_ACCURACY ulushida to'g'ri).
 * Xato javoblar xatolar daftariga tushadi.
 */
async function createDemoProgress(userId: string, subjectId: string, topics: { id: string; title: string }[]) {
  for (const [ti, topic] of topics.entries()) {
    const accuracy = DEMO_ACCURACY[ti];
    if (accuracy == null) continue;

    const material = await db.material.create({
      data: {
        topicId: topic.id,
        title: `[DEMO] ${topic.title} — konspekt`,
        source: "TEXT",
        chunks: {
          create: {
            topicId: topic.id,
            index: 1,
            text: `[DEMO] Bu yerga o'qituvchi «${topic.title}» mavzusi bo'yicha haqiqiy o'quv materialini yuklaydi.`,
          },
        },
      },
      include: { chunks: true },
    });
    const chunk = material.chunks[0];

    const questions = [];
    for (let q = 1; q <= 10; q++) {
      questions.push(
        await db.question.create({
          data: {
            kind: "TEST",
            topicId: topic.id,
            text: `[DEMO] «${topic.title}» mavzusi bo'yicha namunaviy savol №${q}`,
            options: ["A variant", "B variant", "C variant", "D variant"],
            correctIndex: q % 4,
            explanation: "[DEMO] Haqiqiy savollar AI tomonidan material asosida tuziladi.",
            chunkId: chunk.id,
            sourceLabel: `${material.title}, 1-bo'lak`,
            status: "APPROVED",
          },
        }),
      );
    }

    // Har mavzu bir necha kun oldin yechilgan deb belgilanadi
    const when = new Date(Date.now() - (8 - ti) * DAY);
    const correctCount = Math.round(accuracy * questions.length);
    const attempt = await db.attempt.create({
      data: {
        userId,
        subjectId,
        kind: "TEST",
        status: "COMPLETED",
        controlKind: "ORALIQ_1",
        score: Math.round((correctCount / questions.length) * 100),
        startedAt: when,
        finishedAt: new Date(when.getTime() + 12 * 60 * 1000),
      },
    });

    for (const [pi, q] of questions.entries()) {
      const isCorrect = pi < correctCount;
      await db.attemptAnswer.create({
        data: {
          attemptId: attempt.id,
          questionId: q.id,
          topicId: topic.id,
          position: pi + 1,
          selectedIndex: isCorrect ? q.correctIndex : (q.correctIndex + 1) % 4,
          isCorrect,
          answeredAt: when,
        },
      });
      if (!isCorrect) {
        // 1 kundan keyin takrorlash — demo uchun ba'zilari bugun «muddati yetgan»
        await db.mistakeReview.create({
          data: { userId, questionId: q.id, stage: 0, nextReviewAt: new Date(when.getTime() + DAY) },
        });
      }
    }
  }
}

main()
  .catch((e) => {
    console.error("✖ Seed xatosi:", e);
    process.exit(1);
  })
  .finally(() => db.$disconnect());
