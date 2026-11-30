import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Info } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { STRUCTURES } from "@/lib/structures";
import { structureLabel } from "@/i18n";
import { getT } from "@/i18n/server";
import { BackgroundSlideshow } from "@/components/brand/background-slideshow";
import { LoginForm } from "./login-form";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("auth.submit") };
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ structure?: string; next?: string; expired?: string }>;
}) {
  const sp = await searchParams;
  const t = await getT();
  const structure = STRUCTURES.find((s) => s.code === sp.structure && s.isActive) ?? STRUCTURES[0];
  const notice = sp.expired ? t("auth.errors.expired") : undefined;

  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-primary text-white">
      {/* Butun sahifani qoplaydigan, almashib turuvchi rasmlar */}
      <BackgroundSlideshow />
      {/* Navy qatlamlar: formaning o'qilishi uchun o'ng tomon quyuqroq, rasm chapda ochiq */}
      <div className="absolute inset-0 -z-20 bg-primary/55 lg:bg-gradient-to-r lg:from-transparent lg:via-primary/10 lg:to-primary/55" />
      <div className="absolute inset-0 -z-20 bg-gradient-to-b from-primary/60 via-transparent to-primary/80" />
      <div className="bg-grid absolute inset-0 -z-10 opacity-[0.035]" />

      {/* Tepa qator */}
      <header className="flex items-center justify-between px-6 py-6 sm:px-10 lg:px-14 lg:py-8">
        <Logo tone="light" />
        <div className="flex items-center gap-2 sm:gap-3">
          <LanguageSwitcher tone="light" />
          <Link
            href="/"
            className="hidden shrink-0 items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm whitespace-nowrap text-white/90 backdrop-blur-md transition hover:bg-white/20 sm:inline-flex"
          >
            <ArrowLeft className="size-4" />
            {t("auth.changeStructure")}
          </Link>
        </div>
      </header>

      {/* Forma: o'ngda, shisha kartochka */}
      <main className="flex flex-1 items-center justify-center px-6 py-6 sm:px-10 lg:justify-end lg:pl-14 lg:pr-[3vw]">
        {/* Tor kartochka eng o'ngda turadi — rasmdagi odamlarning yuzini yopmaydi */}
        <div className="w-full max-w-[26rem] rounded-3xl border border-white/25 bg-white/[0.08] p-7 shadow-2xl shadow-black/40 ring-1 ring-white/5 backdrop-blur-xl sm:p-9 lg:max-w-[22rem] lg:p-7">
          <div className="flex items-center gap-4">
            <Image
              src={`/emblems/${structure.code}.png`}
              alt=""
              width={160}
              height={160}
              className="size-20 shrink-0 object-contain drop-shadow-[0_6px_14px_rgba(0,0,0,0.45)]"
            />
            <span className="text-lg leading-snug font-semibold text-white">{structureLabel(t, structure.code, structure.name)}</span>
          </div>

          <div className="my-6 h-px bg-gradient-to-r from-gold/60 via-white/20 to-transparent" />

          <h1 className="text-2xl font-bold sm:text-3xl">{t("auth.title")}</h1>
          <p className="mt-1.5 text-sm text-white/70">{t("auth.subtitle")}</p>

          <div className="mt-7">
            <LoginForm structure={structure.code} next={sp.next} notice={notice} />
          </div>

          <p className="mt-6 flex items-start gap-2 text-xs text-white/60">
            <Info className="mt-0.5 size-3.5 shrink-0" />
            {t("auth.noRegister")}
          </p>
        </div>
      </main>

      {/* Past qator */}
      <footer className="flex flex-col gap-1 px-6 py-5 text-sm sm:px-10 lg:flex-row lg:items-end lg:justify-between lg:px-14 lg:py-8">
        <div className="hidden lg:block">
          <p className="text-xs font-semibold tracking-[0.2em] text-gold uppercase">{structureLabel(t, structure.code, structure.name)}</p>
          <p className="mt-1.5 text-xl font-semibold">{t("app.tagline")}</p>
        </div>
        <p className="text-xs text-white/55">{t("footer.rights")}</p>
      </footer>
    </div>
  );
}
