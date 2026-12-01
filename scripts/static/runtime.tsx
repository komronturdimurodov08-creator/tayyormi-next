/**
 * Statik HTML nusxa (html/) uchun brauzer skripti.
 *
 * Next.js serverisiz, file:// orqali ochilganda ham ishlaydi:
 *  - demo login (parol bcrypt xeshi bilan brauzerda tekshiriladi), chiqish, rol bo'yicha himoya;
 *  - til almashtirgich (uz / ru / en papkalari orasida o'tish);
 *  - fon slayd-shousi, «tez orada» xabarlari;
 *  - modda sahifasidagi video-dialog va voqeali misol pleyerlari (asl React komponentlari);
 *  - kutubxonada moddalar bo'yicha qidiruv, admin panelida foydalanuvchilarni filtrlash.
 * Ma'lumotni o'zgartiradigan amallar (saqlash, yaratish, yuklash) statik nusxada ishlamaydi —
 * ular bosilganda tushuntiruvchi xabar chiqadi.
 *
 * scripts/static/export.mjs tomonidan esbuild bilan html/assets/static.js ga yig'iladi.
 */
import { createRoot } from "react-dom/client";
import bcrypt from "bcryptjs";
import { DialoguePlayer, type DialogueData } from "@/components/legal/dialogue-player";
import { ScenarioPlayer } from "@/app/cadet/library/[id]/scenario-player";
import { I18nProvider } from "@/i18n/client";
import { LOCALES, makeT, type Locale } from "@/i18n/core";

type Role = "ADMIN" | "TEACHER" | "CADET";

type StaticInfo = {
  /** html/ ildiziga nisbiy yo'l, masalan "../../" */
  root: string;
  lang: Locale;
  /** Sahifa qaysi rolga tegishli (null — ochiq sahifa) */
  role: Role | null;
  /** Asl URL, masalan "/cadet/library?doc=..." */
  route: string;
  /** Shu sahifaning boshqa tillardagi nusxalari (ildizga nisbatan) */
  alt: Record<Locale, string>;
};
type StaticUser = { login: string; role: Role; hash: string; blocked: boolean };
type SearchItem = { id: string; number: string; title: string; text: string; placeholder: boolean; media: "video" | "scenario" | null };
type Island =
  | { kind: "dialogue"; data: DialogueData }
  | { kind: "scenario"; data: { title: string; scenes: { heading: string; text: string }[]; keyPoints: string[] } };

declare global {
  interface Window {
    __STATIC__: StaticInfo;
    __ROUTES__?: Record<string, string>;
    __USERS__?: StaticUser[];
    __SEARCH__?: Record<string, SearchItem[]>;
  }
}

const S = window.__STATIC__;
const appT = makeT(S.lang);

/** Faqat statik nusxada chiqadigan xabarlar tarjimasi (ilovaning lug'atida yo'q). */
const STATIC_PHRASES: Record<string, { ru: string; en: string }> = {
  "Bu sahifa statik nusxada mavjud emas.": {
    ru: "Эта страница недоступна в статической копии.",
    en: "This page is not available in the static copy.",
  },
  "Bu amal statik nusxada ishlamaydi. To'liq versiya uchun serverni ishga tushiring (npm run dev).": {
    ru: "Это действие не работает в статической копии. Для полной версии запустите сервер (npm run dev).",
    en: "This action doesn't work in the static copy. Run the server (npm run dev) for the full version.",
  },
  "Statik nusxa: kirish faqat demo akkauntlar bilan": {
    ru: "Статическая копия: вход только для демо-аккаунтов",
    en: "Static copy: sign in with demo accounts only",
  },
  "Brauzer ma'lumot saqlashni bloklagan — statik nusxaga kirib bo'lmaydi.": {
    ru: "Браузер блокирует хранение данных — войти в статическую копию нельзя.",
    en: "The browser blocks local storage — you can't sign in to the static copy.",
  },
};

const t: typeof appT = (key, vars) => {
  const p = STATIC_PHRASES[key];
  return p && S.lang !== "uz" ? p[S.lang] : appT(key, vars);
};
const SESSION_KEY = "tayyormi-static-session";
const LANG_KEY = "tayyormi-static-lang";

// ───────────────────────── Yordamchilar ─────────────────────────

function storage(): Storage | null {
  try {
    const k = "__t";
    localStorage.setItem(k, k);
    localStorage.removeItem(k);
    return localStorage;
  } catch {
    return null;
  }
}

/** Asl URL (masalan "/cadet/library?doc=x") uchun statik fayl manzili; topilmasa null. */
function fileFor(url: string, lang: Locale = S.lang): string | null {
  const f = window.__ROUTES__?.[`${lang}:${url}`];
  return f ? S.root + f : null;
}

function go(url: string, lang: Locale = S.lang) {
  const f = fileFor(url, lang);
  if (f) location.href = f;
  else toast(t("Bu sahifa statik nusxada mavjud emas."));
}

let toastBox: HTMLDivElement | null = null;
function toast(message: string) {
  if (!toastBox) {
    toastBox = document.createElement("div");
    toastBox.setAttribute("role", "status");
    toastBox.style.cssText =
      "position:fixed;z-index:9999;right:16px;bottom:16px;left:16px;display:flex;flex-direction:column;align-items:flex-end;gap:8px;pointer-events:none";
    document.body.appendChild(toastBox);
  }
  const el = document.createElement("div");
  el.textContent = message;
  el.style.cssText =
    "max-width:420px;background:#14213d;color:#fff;padding:12px 16px;border-radius:12px;font-size:14px;line-height:1.4;box-shadow:0 10px 30px rgba(0,0,0,.25);transition:opacity .3s,transform .3s;opacity:0;transform:translateY(8px)";
  toastBox.appendChild(el);
  requestAnimationFrame(() => {
    el.style.opacity = "1";
    el.style.transform = "none";
  });
  setTimeout(() => {
    el.style.opacity = "0";
    setTimeout(() => el.remove(), 300);
  }, 3500);
}

const staticOnly = () => toast(t("Bu amal statik nusxada ishlamaydi. To'liq versiya uchun serverni ishga tushiring (npm run dev)."));

/** Element va uning ichidagi tugmalar uchun umumiy «ishlamaydi» xabarini o'chiradi. */
const handled = (el: Element) => el.setAttribute("data-static-handled", "");

// ───────────────────────── Sessiya ─────────────────────────

function readSession(): { login: string; role: Role } | null {
  try {
    return JSON.parse(storage()?.getItem(SESSION_KEY) ?? "null");
  } catch {
    return null;
  }
}

function homeOf(role: Role) {
  return { ADMIN: "/admin", TEACHER: "/teacher", CADET: "/cadet" }[role];
}

// ───────────────────────── Login ─────────────────────────

function setupLogin() {
  const form = document.querySelector<HTMLFormElement>("form:has(input[name=password])");
  if (!form) return;
  handled(form);
  const loginInput = form.querySelector<HTMLInputElement>("input[name=login]")!;
  const passInput = form.querySelector<HTMLInputElement>("input[name=password]")!;
  const submit = form.querySelector<HTMLButtonElement>("button[type=submit]");

  // Parolni ko'rsatish / yashirish
  const eye = passInput.parentElement?.querySelector<HTMLButtonElement>("button[type=button]");
  if (eye) {
    handled(eye);
    eye.addEventListener("click", () => {
      const show = passInput.type === "password";
      passInput.type = show ? "text" : "password";
      eye.setAttribute("aria-label", show ? t("Parolni yashirish") : t("Parolni ko'rsatish"));
      eye.style.color = show ? "#fff" : "";
    });
  }

  // Demo akkauntlar haqida eslatma
  const users = window.__USERS__ ?? [];
  const hint = document.createElement("p");
  hint.className = "rounded-xl border border-white/20 bg-white/10 p-3 text-xs leading-relaxed text-white/80 backdrop-blur-sm";
  hint.textContent = `${t("Statik nusxa: kirish faqat demo akkauntlar bilan")} — ${users.map((u) => u.login).join(", ")}`;
  form.appendChild(hint);

  function showError(message: string) {
    let box = form!.querySelector<HTMLDivElement>("[role=alert]");
    if (!box) {
      box = document.createElement("div");
      box.setAttribute("role", "alert");
      box.className =
        "flex items-start gap-2 rounded-xl border border-red-300/40 bg-red-500/20 p-3 text-sm text-red-50 backdrop-blur-sm";
      form!.insertBefore(box, form!.querySelector("div"));
    }
    box.textContent = message;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    e.stopPropagation();
    const login = loginInput.value.trim();
    const password = passInput.value;
    if (!login || !password) return showError(t("auth.errors.required"));
    if (submit) submit.disabled = true;
    try {
      const user = users.find((u) => u.login === login);
      const ok = !!user && (await bcrypt.compare(password, user.hash));
      if (!user || !ok) return showError(t("auth.errors.invalid"));
      if (user.blocked) return showError(t("auth.errors.blocked"));
      const store = storage();
      if (!store) return showError(t("Brauzer ma'lumot saqlashni bloklagan — statik nusxaga kirib bo'lmaydi."));
      store.setItem(SESSION_KEY, JSON.stringify({ login: user.login, role: user.role }));
      const next = new URLSearchParams(location.search).get("next");
      const home = homeOf(user.role);
      go(next && next.startsWith(home) && fileFor(next) ? next : home);
    } finally {
      if (submit) submit.disabled = false;
    }
  });
}

// ───────────────────────── Chiqish ─────────────────────────

function setupLogout() {
  document.querySelectorAll("form:has(svg.lucide-log-out)").forEach((form) => {
    handled(form);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      e.stopPropagation();
      storage()?.removeItem(SESSION_KEY);
      go("/");
    });
  });
}

// ───────────────────────── Til ─────────────────────────

function setupLanguage() {
  document.querySelectorAll("[role=group][aria-label=Language]").forEach((group) => {
    group.querySelectorAll("button").forEach((btn, i) => {
      handled(btn);
      btn.addEventListener("click", () => {
        const code = LOCALES[i]?.code;
        if (!code || code === S.lang) return;
        storage()?.setItem(LANG_KEY, code);
        location.href = S.root + S.alt[code];
      });
    });
  });
}

// ───────────────────────── Fon slayd-shousi ─────────────────────────

function setupSlideshow() {
  const stage = document.querySelector<HTMLElement>("div[aria-hidden].-z-30");
  const images = stage ? Array.from(stage.querySelectorAll("img")) : [];
  if (images.length < 2) return;
  const dots = Array.from(
    document.querySelectorAll<HTMLButtonElement>(`[role=tablist][aria-label="${t("Fon rasmlari")}"] > button`),
  );
  const vertical = dots[0]?.classList.contains("w-1.5");
  const ON = ["bg-gold", vertical ? "h-8" : "w-8"];
  const OFF = ["bg-white/35", "hover:bg-white/60", vertical ? "h-3" : "w-3"];
  let current = 0;
  let timer = 0;

  function show(next: number) {
    const prev = current;
    current = next;
    images.forEach((img, i) => {
      img.classList.toggle("opacity-100", i === current);
      img.classList.toggle("opacity-0", i !== current);
      img.classList.toggle("animate-kenburns", i === current || i === prev);
    });
    dots.forEach((d, i) => {
      d.classList.remove(...ON, ...OFF);
      d.classList.add(...(i === current ? ON : OFF));
      d.setAttribute("aria-selected", String(i === current));
    });
    clearTimeout(timer);
    timer = window.setTimeout(() => show((current + 1) % images.length), 7000);
  }

  dots.forEach((d, i) => {
    handled(d);
    d.addEventListener("click", () => i !== current && show(i));
  });
  // Statik nusxada barcha rasmlar oldindan yuklanadi
  images.forEach((img) => img.setAttribute("loading", "eager"));
  timer = window.setTimeout(() => show(1), 7000);
}

// ───────────────────────── Bosh sahifa: «tez orada» ─────────────────────────

function setupSoon() {
  const badge = t("home.soonBadge");
  document.querySelectorAll<HTMLButtonElement>("button[aria-label]").forEach((b) => {
    if (!b.getAttribute("aria-label")!.endsWith(`— ${badge}`)) return;
    handled(b);
    b.addEventListener("click", () => toast(t("home.soonToast")));
  });
}

// ───────────────────────── Modda sahifasi: pleyerlar ─────────────────────────

function setupIsland() {
  const json = document.getElementById("static-island");
  if (!json) return;
  const island = JSON.parse(json.textContent || "null") as Island | null;
  const old = document.querySelector("main section > div");
  if (!island || !old) return;
  const host = document.createElement("div");
  host.setAttribute("data-static-island", "");
  old.replaceWith(host);
  createRoot(host).render(
    <I18nProvider locale={S.lang}>
      {island.kind === "dialogue" ? (
        <DialoguePlayer data={island.data} />
      ) : (
        <ScenarioPlayer title={island.data.title} scenes={island.data.scenes} keyPoints={island.data.keyPoints} />
      )}
    </I18nProvider>,
  );
}

// ───────────────────────── Kutubxona: qidiruv ─────────────────────────

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

function setupLibrarySearch() {
  const form = document.querySelector<HTMLFormElement>("form:has(input[name=q]):has(input[name=doc])");
  if (!form) return;
  handled(form);
  const docId = form.querySelector<HTMLInputElement>("input[name=doc]")!.value;
  const input = form.querySelector<HTMLInputElement>("input[name=q]")!;
  const articlesUrl = `/cadet/library?doc=${docId}&view=articles`;

  form.addEventListener("submit", (e) => {
    e.preventDefault();
    e.stopPropagation();
    const q = input.value.trim();
    if (S.route === articlesUrl) {
      history.replaceState(null, "", q ? `#q=${encodeURIComponent(q)}` : location.pathname);
      render(q);
    } else {
      const f = fileFor(articlesUrl);
      if (f) location.href = f + (q ? `#q=${encodeURIComponent(q)}` : "");
    }
  });

  if (S.route !== articlesUrl) return;
  const card = form.closest(".rounded-xl")!;
  const initialList = card.querySelector("ul.divide-y");
  // Iloji bo'lsa «Video/Voqea» belgisi bor qatorni shablon qilamiz
  const template = (initialList?.querySelector("li:has(a > :nth-child(3))") ?? initialList?.querySelector("li"))?.cloneNode(
    true,
  ) as HTMLLIElement | undefined;
  const initialHtml = initialList?.outerHTML ?? "";

  function render(q: string) {
    const items = window.__SEARCH__?.[docId];
    if (!items || !template) return;
    const needle = q.toLowerCase();
    const found = q
      ? items.filter(
          (a) => a.number.startsWith(q) || a.title.toLowerCase().includes(needle) || a.text.toLowerCase().includes(needle),
        )
      : null;
    // Eski ro'yxat yoki «topilmadi» blokini almashtiramiz
    const current = card.querySelector(":scope > ul.divide-y, :scope > [data-static-empty]");
    let next: Element;
    if (!found) {
      const holder = document.createElement("div");
      holder.innerHTML = initialHtml;
      next = holder.firstElementChild!;
    } else if (found.length === 0) {
      next = document.createElement("div");
      next.setAttribute("data-static-empty", "");
      next.className = "flex flex-col items-center px-6 py-14 text-center text-sm text-muted-foreground";
      next.textContent = t("Modda topilmadi");
    } else {
      const ul = document.createElement("ul");
      ul.className = "divide-y";
      for (const a of found.slice(0, 300)) {
        const li = template.cloneNode(true) as HTMLLIElement;
        const link = li.querySelector("a")!;
        link.href = fileFor(`/cadet/library/${a.id}`) ?? "#";
        const [num, body, badge] = Array.from(link.children) as HTMLElement[];
        num.textContent = a.number;
        const title = a.placeholder ? t("Matn hali yuklanmagan") : a.title || t("Sarlavhasiz");
        body.innerHTML =
          `<p class="font-medium">${escapeHtml(title)}</p>` +
          (a.placeholder ? "" : `<p class="mt-0.5 line-clamp-2 text-sm text-muted-foreground">${escapeHtml(a.text.slice(0, 400))}</p>`);
        if (badge) {
          if (a.media) badge.lastChild!.textContent = a.media === "video" ? t("Video") : t("Voqea");
          else badge.remove();
        }
        ul.appendChild(li);
      }
      next = ul;
    }
    if (current) current.replaceWith(next);
    else card.appendChild(next);
  }

  const q = decodeURIComponent(location.hash.match(/^#q=(.*)$/)?.[1] ?? "");
  if (q) {
    input.value = q;
    render(q);
  }
}

// ───────────────────────── Admin: foydalanuvchilar filtri ─────────────────────────

function setupUserFilters() {
  if (!S.route.startsWith("/admin/users")) return;
  const tabs = document.querySelector(`[role=tablist][aria-label="${t("Rol bo'yicha filtr")}"]`);
  const roles = ["ALL", "TEACHER", "CADET", "ADMIN"];
  tabs?.querySelectorAll("button").forEach((b, i) => {
    handled(b);
    b.addEventListener("click", () => go(roles[i] === "ALL" ? "/admin/users" : `/admin/users?role=${roles[i]}`));
  });
  const search = document.querySelector<HTMLInputElement>(`input[aria-label="${t("Qidirish")}"]`);
  if (search) {
    search.addEventListener("input", () => {
      const q = search.value.trim().toLowerCase();
      document.querySelectorAll<HTMLTableRowElement>("tbody tr").forEach((tr) => {
        tr.style.display = !q || tr.textContent!.toLowerCase().includes(q) ? "" : "none";
      });
    });
  }
}

// ───────────────────────── Qolgan tugma va formalar ─────────────────────────

function setupFallbacks() {
  document.addEventListener(
    "click",
    (e) => {
      const target = e.target as Element;
      const missing = target.closest("a[data-static-missing]");
      if (missing) {
        e.preventDefault();
        toast(t("Bu sahifa statik nusxada mavjud emas."));
        return;
      }
      const btn = target.closest("button");
      if (!btn || btn.closest("[data-static-handled], [data-static-island]")) return;
      if (btn.type === "submit" && btn.form) return; // formaning submit hodisasi ushlanadi
      e.preventDefault();
      staticOnly();
    },
    true,
  );
  document.addEventListener(
    "submit",
    (e) => {
      const form = e.target as HTMLFormElement;
      if (form.closest("[data-static-handled]")) return;
      e.preventDefault();
      staticOnly();
    },
    true,
  );
}

// ───────────────────────── Ishga tushirish ─────────────────────────

function init() {
  setupLanguage();
  setupLogin();
  setupLogout();
  setupSlideshow();
  setupSoon();
  setupIsland();
  setupLibrarySearch();
  setupUserFilters();
  setupFallbacks();
}

if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
else init();
