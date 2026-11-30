# TayyorMi? — Next.js MVP

Huquqni muhofaza qiluvchi organlar ta'lim muassasalari kursantlari uchun AI asosidagi tayyorgarlik platformasi.
MVP'da faqat **Bojxona** yo'nalishi faol.

## Ishga tushirish

```bash
npm install
cp .env.example .env          # DATABASE_URL, DIRECT_URL, SESSION_SECRET ni to'ldiring
npm run db:push               # sxemani bazaga yozish
npm run db:seed               # demo ma'lumotlar
npm run dev                   # http://localhost:3000
```

Demo akkauntlar (`.env.example`ga qarang): `admin`, `teacher`, `kursant1..3`.

## Bojxona kodeksi

`data/bojxona-kodeksi.json` faylini lex.uz'dagi rasmiy matn bilan to'ldiring, so'ng `npm run db:seed`.
Fayl bo'sh bo'lsa, «[lex.uz'dan rasmiy matnni qo'ying]» belgili 2 ta namuna yaratiladi.

## Tuzilma

```
prisma/schema.prisma   ma'lumotlar modeli
prisma/seed.ts         demo seed
data/                  normativ hujjatlar JSON
src/app/               sahifalar (App Router)
src/components/ui/     shadcn/ui
src/i18n/uz.json       barcha interfeys matnlari
src/lib/legal/         kodeks JSON importi (seed + o'qituvchi paneli)
```
