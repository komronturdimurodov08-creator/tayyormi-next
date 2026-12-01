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

## Statik HTML nusxa (serversiz)

`html/` papkasida saytning to'liq statik nusxasi bor: `html/index.html` ni brauzerda ikki marta bosib oching.
Unda bosh sahifa, login, kursant / o'qituvchi / admin panellari, 3 til (UZ/RU/EN), kutubxona va moddalar
(qidiruv, video-dialog pleyeri) ishlaydi. Ma'lumotlar eksport qilingan paytdagi holatda qotib qoladi;
saqlash, yaratish, yuklash kabi amallar faqat server bilan ishlaydi.

Kirish faqat demo akkauntlar bilan (har roldan bittadan; parol — bazadagi parol).

Nusxani yangilash:

```bash
npm run dev            # bir terminalda
npm run export:html    # ikkinchisida — html/ qaytadan yoziladi
```

Demo akkauntlarni `STATIC_CADET`, `STATIC_TEACHER`, `STATIC_ADMIN` (login) bilan tanlash mumkin.
Eslatma: `html/assets/users.js` da demo akkauntlarning parol xeshlari (bcrypt) bor — nusxani
ochiq joyga qo'yishdan oldin demo parollarni almashtiring.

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
