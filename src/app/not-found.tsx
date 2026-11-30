import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Logo } from "@/components/brand/logo";
import { getT } from "@/i18n/server";

export default async function NotFound() {
  const t = await getT();
  return (
    <div className="grid min-h-dvh place-items-center px-4">
      <div className="text-center">
        <Logo />
        <h1 className="mt-6 text-2xl font-semibold">{t("Sahifa topilmadi")}</h1>
        <Button asChild className="mt-6">
          <Link href="/">{t("Bosh sahifaga qaytish")}</Link>
        </Button>
      </div>
    </div>
  );
}
