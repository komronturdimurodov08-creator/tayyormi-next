/**
 * Saytning statik HTML nusxasi (html/ papkasi) — serversiz, brauzerda to'g'ridan-to'g'ri ochiladi.
 *
 * Ishlatish:
 *   1) npm run dev                 (boshqa terminalda, bazaga ulangan holda)
 *   2) npm run export:html
 *   3) html/index.html ni brauzerda oching
 *
 * Nima qiladi:
 *  - har bir rol (mehmon, kursant, o'qituvchi, admin) va har bir til (uz/ru/en) uchun
 *    serverdan sahifalarni render qildirib oladi (havolalar bo'yicha yuradi);
 *  - Next.js skriptlarini olib tashlab, havolalarni nisbiy .html fayllarga, rasm/shrift/PDF'larni
 *    mahalliy nusxalarga almashtiradi;
 *  - scripts/static/runtime.tsx ni esbuild bilan html/assets/static.js ga yig'adi
 *    (login, til, slayd-shou, pleyerlar, qidiruv).
 *
 * Moddalar sahifalari faqat o'zbekcha yig'iladi (matn baribir o'zbekcha); ru/en bo'limlari shularga havola qiladi.
 * Demo akkauntlar: STATIC_CADET / STATIC_TEACHER / STATIC_ADMIN (login), bo'lmasa bazadagi birinchisi.
 */
import fs from "node:fs";
import path from "node:path";
import { sealData } from "iron-session";
import { PrismaClient } from "@prisma/client";
import { build } from "esbuild";

const ROOT = process.cwd();
const OUT = path.join(ROOT, "html");
const BASE = (process.env.STATIC_BASE ?? "http://localhost:3000").replace(/\/$/, "");
const LANGS = ["uz", "ru", "en"];
const CONCURRENCY = Number(process.env.STATIC_CONCURRENCY ?? 4);
const MAX_PAGES = 4000;

try {
  process.loadEnvFile(path.join(ROOT, ".env"));
} catch {
  // .env bo'lmasa — muhit o'zgaruvchilaridan
}
if (!process.env.SESSION_SECRET) throw new Error("SESSION_SECRET topilmadi (.env)");

// ───────────────────────── URL qoidalari ─────────────────────────

/** Sahifaga ta'sir qilmaydigan yoki statik nusxada keraksiz parametrlar. */
const DROP_PARAMS = new Set(["new", "next", "expired", "structure"]);
/** Parametrlari umuman e'tiborga olinmaydigan sahifalar. */
const NO_QUERY = new Set(["/login", "/change-password", "/cadet/professor"]);

const isPage = (p) => p === "/" || /^\/(login|change-password|cadet|teacher|admin)(\/|$)/.test(p);
const isArticle = (url) => /^\/cadet\/library\/[^/?]+$/.test(url);
const roleOf = (p) =>
  p.startsWith("/cadet") ? "CADET" : p.startsWith("/teacher") ? "TEACHER" : p.startsWith("/admin") ? "ADMIN" : null;

/** URL'ning yagona ko'rinishi: yo'l + saralangan parametrlar. */
function canonical(u) {
  const p = u.pathname.replace(/\/+$/, "") || "/";
  let params = [...u.searchParams].filter(([k, v]) => !DROP_PARAMS.has(k) && v !== "");
  if (NO_QUERY.has(p)) params = [];
  params.sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  const q = new URLSearchParams(params).toString();
  return q ? `${p}?${q}` : p;
}

/** Dars jadvali cheksiz oldinga/orqaga ketadi — faqat yaqin haftalarni yig'amiz. */
const today = new Date();
today.setHours(0, 0, 0, 0);
function inWindow(url) {
  const u = new URL(url, BASE);
  if (!/^\/(cadet|admin)\/schedule$/.test(u.pathname)) return true;
  const d = u.searchParams.get("d");
  if (!d) return true;
  const date = new Date(`${d}T00:00:00`);
  if (Number.isNaN(date.getTime())) return false;
  if (u.searchParams.get("v") === "month") {
    const m = (date.getFullYear() - today.getFullYear()) * 12 + date.getMonth() - today.getMonth();
    return m >= -1 && m <= 2;
  }
  const days = (date.getTime() - today.getTime()) / 864e5;
  return days >= -21 && days <= 49;
}

/** Sahifa fayli: "/" → index.html, "/cadet/library?doc=x" → cadet/library~doc-x.html; ru/en — o'z papkasida. */
function fileOf(lang, url) {
  const [p, q] = url.split("?");
  let name = p === "/" ? "index" : p.slice(1);
  if (q) name += "~" + q.replace(/=/g, "-").replace(/&/g, "~").replace(/[^\w.~-]/g, "_");
  return (lang === "uz" ? "" : `${lang}/`) + name + ".html";
}

/** Maqola sahifalari faqat uz'da bor. */
const keyOf = (lang, url) => (isArticle(url) ? `uz:${url}` : `${lang}:${url}`);

const rel = (fromFile, toFile) => {
  const r = path.posix.relative(path.posix.dirname(fromFile), toFile);
  return r === "" ? path.posix.basename(toFile) : r;
};
const rootOf = (file) => "../".repeat(file.split("/").length - 1);
const decodeEntities = (s) =>
  s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const jsonForScript = (v) => JSON.stringify(v).replace(/</g, "\\u003c");

// ───────────────────────── Ma'lumotlar bazasi ─────────────────────────

const db = new PrismaClient();

async function pickUser(role, login) {
  const where = { role, isBlocked: false, ...(login && { login }) };
  return (
    (await db.user.findFirst({ where, include: { structure: true }, orderBy: { createdAt: "asc" } })) ??
    (await db.user.findFirst({ where: { role, isBlocked: false }, include: { structure: true }, orderBy: { createdAt: "asc" } }))
  );
}

const demo = {
  CADET: await pickUser("CADET", process.env.STATIC_CADET ?? "kursant1"),
  TEACHER: await pickUser("TEACHER", process.env.STATIC_TEACHER ?? "teacher"),
  ADMIN: await pickUser("ADMIN", process.env.STATIC_ADMIN),
};
const cookies = { null: "" };
for (const [role, user] of Object.entries(demo)) {
  if (!user) {
    console.warn(`! ${role} roli uchun foydalanuvchi topilmadi — bu bo'lim yig'ilmaydi`);
    continue;
  }
  const sealed = await sealData(
    { userId: user.id, role: user.role, structureCode: user.structure.code },
    { password: process.env.SESSION_SECRET, ttl: 60 * 60 * 12 },
  );
  cookies[role] = `tayyormi_session=${sealed}`;
}
console.log(
  "Demo akkauntlar:",
  Object.entries(demo)
    .map(([r, u]) => `${r}=${u?.login ?? "—"}`)
    .join(", "),
);

// ───────────────────────── 1-bosqich: sahifalarni yig'ish ─────────────────────────

/** key ("uz:/cadet") → { lang, url, file, role, html } */
const pages = new Map();
const failed = new Map();
const queue = [];
const seen = new Set();

function enqueue(lang, url) {
  const key = keyOf(lang, url);
  if (seen.has(key)) return;
  const path0 = url.split("?")[0];
  if (!isPage(path0) || !inWindow(url)) return;
  const role = path0 === "/change-password" ? "CADET" : roleOf(path0);
  if (!cookies[role] && role) return;
  if (seen.size >= MAX_PAGES) return;
  seen.add(key);
  queue.push({ key, lang: key.slice(0, 2), url, role });
}

/** HTML'dagi ichki sahifa havolalari. */
function linksOf(html, pageUrl) {
  const out = [];
  for (const m of html.matchAll(/<a\s[^>]*?href="([^"]*)"/g)) {
    const href = decodeEntities(m[1]);
    if (/^(#|[a-z][\w+.-]*:|\/\/)/i.test(href)) continue;
    const u = new URL(href, BASE + pageUrl);
    if (isPage(u.pathname)) out.push(canonical(u));
  }
  return out;
}

async function fetchPage(item) {
  const cookie = [cookies[item.role] ?? "", `lang=${item.lang}`].filter(Boolean).join("; ");
  const res = await fetch(BASE + item.url, { headers: { cookie }, redirect: "manual" });
  const html = await res.text();
  return { status: res.status, location: res.headers.get("location"), html };
}

for (const lang of LANGS) {
  for (const url of ["/", "/login", "/change-password", "/cadet", "/teacher", "/admin"]) enqueue(lang, url);
  // Admin: rol bo'yicha filtr yorliqlari (havola emas, tugma)
  for (const r of ["TEACHER", "CADET", "ADMIN"]) enqueue(lang, `/admin/users?role=${r}`);
  // Kutubxona: har bir hujjatning PDF va moddalar ko'rinishi
  if (demo.CADET) {
    const docs = await db.legalDocument.findMany({ where: { structureId: demo.CADET.structureId }, select: { id: true } });
    for (const d of docs) {
      enqueue(lang, `/cadet/library?doc=${d.id}`);
      enqueue(lang, `/cadet/library?doc=${d.id}&view=articles`);
    }
  }
}
// Barcha moddalar (ro'yxatda 300 tagacha ko'rinadi, qidiruv esa hammasini topadi)
const allArticles = demo.CADET
  ? await db.legalArticle.findMany({
      where: { document: { structureId: demo.CADET.structureId } },
      select: { id: true },
    })
  : [];
for (const a of allArticles) enqueue("uz", `/cadet/library/${a.id}`);

const started = Date.now();
let done = 0;
async function worker() {
  while (queue.length) {
    const item = queue.shift();
    try {
      const r = await fetchPage(item);
      if (r.status !== 200) {
        failed.set(item.key, `${r.status}${r.location ? ` → ${r.location}` : ""}`);
        continue;
      }
      pages.set(item.key, { ...item, file: fileOf(item.lang, item.url), html: r.html });
      for (const link of linksOf(r.html, item.url)) enqueue(item.lang, link);
    } catch (e) {
      failed.set(item.key, String(e?.message ?? e));
    }
    if (++done % 25 === 0) {
      console.log(`  ${done} ta sahifa (navbatda ${queue.length}) — ${Math.round((Date.now() - started) / 1000)} s`);
    }
  }
}
console.log(`Sahifalar yig'ilmoqda: ${BASE}`);
try {
  await fetch(BASE + "/", { redirect: "manual" });
} catch {
  throw new Error(`${BASE} ga ulanib bo'lmadi. Avval «npm run dev» ni ishga tushiring.`);
}
// Navbat bo'shab qolsa ham boshqa ishchilar yangi havola qo'shishi mumkin — to'liq tugaguncha aylanamiz
while (queue.length) await Promise.all(Array.from({ length: CONCURRENCY }, worker));
console.log(`✓ ${pages.size} ta sahifa yig'ildi, ${failed.size} tasi o'tkazib yuborildi`);
for (const [k, why] of failed) console.log(`  – ${k}: ${why}`);
if (!pages.has("uz:/")) throw new Error("Bosh sahifa yig'ilmadi — server ishlayotganini tekshiring");

// ───────────────────────── 2-bosqich: yozish ─────────────────────────

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, "assets"), { recursive: true });

const assets = new Map(); // server yo'li (query bilan) → html/ ichidagi fayl
const write = (file, data) => {
  const full = path.join(OUT, file);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, data);
};

/** Rasm, PDF, shrift kabi fayl: html/ ichidagi joyini qaytaradi va yuklab olish ro'yxatiga qo'shadi. */
function assetFile(serverPath) {
  const u = new URL(serverPath, BASE);
  if (u.pathname === "/_next/image") return assetFile(u.searchParams.get("url") ?? "/");
  const local = u.pathname.startsWith("/_next/static/media/")
    ? `assets/media/${path.posix.basename(u.pathname)}`
    : decodeURIComponent(u.pathname.slice(1));
  if (!local || local.startsWith("_next/")) return null;
  assets.set(u.pathname + u.search, local);
  return local;
}

const encodePath = (p) => p.split("/").map(encodeURIComponent).join("/");

/** Sahifadagi bitta havola/manbani statik nusxaga moslaydi. null — sahifa yig'ilmagan. */
function mapRef(raw, page) {
  const value = decodeEntities(raw);
  if (/^(#|[a-z][\w+.-]*:|\/\/)/i.test(value)) return { value: raw };
  const u = new URL(value, BASE + page.url);
  if (u.origin !== BASE) return { value: raw };
  if (isPage(u.pathname)) {
    const target = pages.get(keyOf(page.lang, canonical(u)));
    return target ? { value: rel(page.file, target.file) + u.hash } : { missing: true };
  }
  const local = assetFile(u.pathname + u.search);
  return local ? { value: encodePath(rel(page.file, local)) + u.hash } : { value: "#" };
}

const cssHrefs = new Set();

// Hujjatlar bo'yicha qidiruv indeksi (kutubxona sahifalari uchun)
const searchDocs = new Set();
async function writeSearchIndex(docId) {
  const rows = await db.legalArticle.findMany({
    where: { documentId: docId },
    orderBy: [{ sortKey: "asc" }, { number: "asc" }],
    select: {
      id: true,
      number: true,
      title: true,
      text: true,
      isPlaceholder: true,
      scenario: { select: { id: true } },
      videos: { where: { status: "APPROVED" }, select: { id: true } },
    },
  });
  const items = rows.map((a) => ({
    id: a.id,
    number: a.number,
    title: a.title,
    text: a.text,
    placeholder: a.isPlaceholder,
    media: a.videos.length ? "video" : a.scenario ? "scenario" : null,
  }));
  write(`assets/search/${docId}.js`, `(window.__SEARCH__=window.__SEARCH__||{})[${JSON.stringify(docId)}]=${jsonForScript(items)};`);
}

/** Modda sahifasidagi pleyer uchun ma'lumot (sahifadagi mantiq bilan bir xil tartibda). */
async function islandOf(articleId) {
  const a = await db.legalArticle.findUnique({
    where: { id: articleId },
    select: {
      isPlaceholder: true,
      scenario: { select: { data: true } },
      videos: { where: { status: "APPROVED", kind: "AI_GENERATED" }, orderBy: { createdAt: "asc" }, select: { script: true } },
    },
  });
  if (!a || a.isPlaceholder) return null;
  const dialogue = a.videos.find((v) => v.script && Array.isArray(v.script.scenes) && Array.isArray(v.script.characters));
  if (dialogue) return { kind: "dialogue", data: dialogue.script };
  const s = a.scenario?.data;
  if (s && Array.isArray(s.scenes)) return { kind: "scenario", data: s };
  return null;
}

const homes = (lang) =>
  Object.fromEntries(
    ["ADMIN", "TEACHER", "CADET"].map((r) => [r, pages.get(`${lang}:${{ ADMIN: "/admin", TEACHER: "/teacher", CADET: "/cadet" }[r]}`)?.file]),
  );

/** Statik nusxada sahifa ochilishidan oldin: rol mos kelmasa — loginga (middleware o'rnida). */
const GUARD = `(function(){var S=window.__STATIC__,s;try{s=JSON.parse(localStorage.getItem("tayyormi-static-session")||"null")}catch(e){return}
if(S.role){if(!s||s.role!==S.role){location.replace(S.root+(s&&S.homes[s.role]?S.homes[s.role]:S.login+"?next="+encodeURIComponent(S.route)));}}
else if(S.isLogin&&s&&S.homes[s.role]){location.replace(S.root+S.homes[s.role]);}})();`;

let n = 0;
for (const page of pages.values()) {
  let h = page.html;

  h = h.replace(/<link\b[^>]*rel="stylesheet"[^>]*>/g, (tag) => {
    const href = tag.match(/href="([^"]+)"/)?.[1];
    if (href && href.startsWith("/_next/")) {
      cssHrefs.add(decodeEntities(href));
      return "";
    }
    return tag;
  });
  h = h
    .replace(/<script\b[\s\S]*?<\/script>/gi, "")
    .replace(/<link\b[^>]*\brel="(?:preload|modulepreload|prefetch|dns-prefetch|preconnect|expect)"[^>]*>/gi, "")
    .replace(/<style\b[^>]*data-next-hide-fouc[^>]*>[\s\S]*?<\/style>/gi, "")
    .replace(/<noscript\b[^>]*data-next-hide-fouc[^>]*>[\s\S]*?<\/noscript>/gi, "")
    .replace(/\s(?:srcset|srcSet|imagesrcset|imagesizes)="[^"]*"/g, "");

  // Har bir tegning href/src/poster atributlari (React atributdagi «>» ni &gt; qilib yozadi)
  h = h.replace(/<([a-zA-Z][\w-]*)(\s[^>]*)?>/g, (m, tag, attrs) => {
    if (!attrs) return m;
    const next = attrs.replace(/\s(href|src|poster)="([^"]*)"/g, (_, name, val) => {
      const r = mapRef(val, page);
      if (!r.missing) return ` ${name}="${r.value}"`;
      return tag.toLowerCase() === "a" && name === "href" ? ` href="#" data-static-missing=""` : ` ${name}="#"`;
    });
    return `<${tag}${next}>`;
  });
  h = h.replace(/url\((&quot;|&#x27;|'|")?(\/[^)"'&]+)(&quot;|&#x27;|'|")?\)/g, (m, q1, val) => {
    const local = assetFile(val);
    return local ? `url(${encodePath(rel(page.file, local))})` : m;
  });

  const root = rootOf(page.file);
  const loginFile = pages.get(`${page.lang}:/login`)?.file ?? "login.html";
  // Shu sahifaning boshqa tildagi nusxasi; bo'lmasa (modda sahifalari faqat uz) — o'sha tildagi bo'lim bosh sahifasi
  const alt = {};
  for (const l of LANGS) {
    const section = isArticle(page.url) ? "/cadet/library" : ({ CADET: "/cadet", TEACHER: "/teacher", ADMIN: "/admin" }[page.role] ?? "/");
    const same = isArticle(page.url) && l !== "uz" ? null : pages.get(keyOf(l, page.url));
    alt[l] = (same ?? pages.get(`${l}:${section}`))?.file ?? "index.html";
  }

  const info = {
    root,
    lang: page.lang,
    role: page.url === "/change-password" ? null : page.role,
    route: page.url,
    alt,
    homes: homes(page.lang),
    login: loginFile,
    isLogin: page.url === "/login",
  };
  let head = `<meta name="generator" content="TayyorMi static export">
<link rel="stylesheet" href="${root}assets/style.css">
<script>window.__STATIC__=${jsonForScript(info)};${GUARD}</script>
<script defer src="${root}assets/routes.js"></script>`;
  if (page.url === "/login") head += `\n<script defer src="${root}assets/users.js"></script>`;
  const docId = page.url.match(/^\/cadet\/library\?doc=([^&]+)/)?.[1];
  if (docId) {
    searchDocs.add(docId);
    head += `\n<script defer src="${root}assets/search/${docId}.js"></script>`;
  }
  head += `\n<script defer src="${root}assets/static.js"></script>`;
  if (isArticle(page.url)) {
    const island = await islandOf(page.url.split("/").pop());
    if (island) head += `\n<script type="application/json" id="static-island">${jsonForScript(island)}</script>`;
  }
  h = h.replace(/<\/head>/i, `${head}\n</head>`);

  write(page.file, h);
  if (++n % 100 === 0) console.log(`  ${n} ta fayl yozildi`);
}

// Marshrutlar xaritasi: "uz:/cadet/library?doc=x" → fayl (til almashtirish, login, filtrlar uchun)
const routes = {};
for (const p of pages.values()) {
  if (isArticle(p.url)) for (const l of LANGS) routes[`${l}:${p.url}`] = p.file;
  else routes[`${p.lang}:${p.url}`] = p.file;
}
write("assets/routes.js", `window.__ROUTES__=${jsonForScript(routes)};`);

// Login: faqat demo akkauntlar (parol bcrypt xeshi bilan brauzerda tekshiriladi)
const users = Object.values(demo)
  .filter(Boolean)
  .map((u) => ({ login: u.login, role: u.role, hash: u.passwordHash, blocked: u.isBlocked }));
write("assets/users.js", `window.__USERS__=${jsonForScript(users)};`);

for (const id of searchDocs) await writeSearchIndex(id);

// ───────────────────────── CSS, rasm, shrift, PDF ─────────────────────────

let css = "";
for (const href of cssHrefs) {
  const res = await fetch(BASE + href);
  let text = await res.text();
  text = text.replace(/url\((['"]?)([^)'"]+)\1\)/g, (m, q, val) => {
    if (/^(data:|#|[a-z]+:)/i.test(val)) return m;
    const local = assetFile(new URL(val, BASE + href).pathname);
    return local ? `url(${encodePath(rel("assets/style.css", local))})` : m;
  });
  css += `/* ${href.split("?")[0]} */\n${text}\n`;
}
write("assets/style.css", css);

let missingAssets = 0;
await Promise.all(
  [...assets].map(async ([serverPath, local]) => {
    const res = await fetch(BASE + serverPath);
    if (!res.ok) {
      missingAssets++;
      console.warn(`  ! ${serverPath}: ${res.status}`);
      return;
    }
    write(local, Buffer.from(await res.arrayBuffer()));
  }),
);
console.log(`✓ ${cssHrefs.size} ta CSS, ${assets.size - missingAssets} ta fayl (rasm, shrift, PDF)`);

// ───────────────────────── Brauzer skripti ─────────────────────────

/** Server action'lar va Next.js routeri statik nusxada yo'q — o'rniga bo'sh funksiyalar. */
const stubs = {
  name: "static-stubs",
  setup(b) {
    b.onResolve({ filter: /^next\/navigation$/ }, () => ({ path: "next-navigation", namespace: "stub" }));
    b.onResolve({ filter: /\/actions$/ }, (args) => ({
      path: path.resolve(args.resolveDir, args.path) + ".ts",
      namespace: "stub-actions",
    }));
    b.onLoad({ filter: /.*/, namespace: "stub" }, () => ({
      loader: "js",
      contents: `export const useRouter=()=>({refresh(){},push(){},replace(){},back(){history.back()}});
export const usePathname=()=>location.pathname;export const useSearchParams=()=>new URLSearchParams(location.search);`,
    }));
    b.onLoad({ filter: /.*/, namespace: "stub-actions" }, (args) => {
      const src = fs.readFileSync(args.path, "utf8");
      const names = [...src.matchAll(/export\s+async\s+function\s+(\w+)/g)].map((m) => m[1]);
      return {
        loader: "js",
        contents: names
          .map((nm) => `export async function ${nm}(){return {error:"Bu amal statik nusxada ishlamaydi"}}`)
          .join("\n"),
      };
    });
  },
};

await build({
  entryPoints: [path.join(ROOT, "scripts/static/runtime.tsx")],
  outfile: path.join(OUT, "assets/static.js"),
  bundle: true,
  format: "iife",
  platform: "browser",
  target: ["es2020"],
  minify: true,
  jsx: "automatic",
  legalComments: "none",
  tsconfig: path.join(ROOT, "tsconfig.json"),
  define: { "process.env.NODE_ENV": '"production"' },
  plugins: [stubs],
  logLevel: "warning",
});

await db.$disconnect();
console.log(`✓ Tayyor: ${path.relative(ROOT, OUT)}/index.html (${Math.round((Date.now() - started) / 1000)} s)`);
