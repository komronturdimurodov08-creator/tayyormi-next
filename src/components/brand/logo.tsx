import Image from "next/image";
import Link from "next/link";
import { getT } from "@/i18n/server";
import { cn } from "@/lib/utils";

/**
 * Logotip: qalqon ichidagi kitob va tasdiq belgisi + «TayyorMi?» (savol belgisi oltin rangda).
 * tone="light" — rasm/qorong'i fon ustida: shisha plitka, oq yozuv va kichik pastki yozuv.
 */
export async function Logo({
  className,
  href = "/",
  tone = "dark",
  tagline = true,
}: {
  className?: string;
  href?: string;
  tone?: "dark" | "light";
  /** tone="light" da logotip ostidagi kichik yozuv. Tor joyda (yon menyu) o'chiriladi. */
  tagline?: boolean;
}) {
  const light = tone === "light";
  const t = await getT();
  return (
    <Link href={href} className={cn("inline-flex items-center gap-3 tracking-tight", className)}>
      <span
        className={cn(
          "grid shrink-0 place-items-center rounded-xl",
          light
            ? "size-12 bg-primary/70 shadow-lg shadow-black/30 ring-1 ring-gold/50 backdrop-blur-md"
            : "size-10 bg-primary shadow-sm ring-1 ring-gold/30",
        )}
      >
        <Image
          src="/logo-mark.png"
          alt=""
          width={32}
          height={32}
          priority
          className={cn("object-contain", light ? "size-8" : "size-7")}
        />
      </span>
      <span className="flex flex-col leading-none">
        <span className={cn("text-xl font-bold", light ? "text-white drop-shadow-sm" : "text-primary")}>
          TayyorMi<span className="text-gold">?</span>
        </span>
        {light && tagline && (
          <span className="mt-1.5 text-[10px] font-medium tracking-[0.22em] text-white/70 uppercase">
            {t("Nazoratga tayyorgarlik")}
          </span>
        )}
      </span>
    </Link>
  );
}
