import Link from "next/link";
import { LogIn } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { getT } from "@/i18n/server";
import { LanguageSwitcher } from "./language-switcher";

/** Bosh sahifa sarlavhasi: hero ustida shaffof turadi (rasm ustida o'qilishi uchun yorug' yozuv). */
export async function SiteHeader() {
  const t = await getT();
  return (
    <header className="absolute inset-x-0 top-0 z-30">
      <div className="mx-auto flex h-20 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo tone="light" />
        <div className="flex items-center gap-2 sm:gap-3">
          <LanguageSwitcher tone="light" />
          <Link
            href="/login"
            className="hidden items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 text-sm font-medium text-white backdrop-blur-md transition hover:bg-white/20 sm:inline-flex"
          >
            <LogIn className="size-4" />
            {t("auth.submit")}
          </Link>
        </div>
      </div>
    </header>
  );
}
