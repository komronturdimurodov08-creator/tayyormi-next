import { redirect } from "next/navigation";
import { KeyRound } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { getCurrentUser } from "@/lib/auth/session";
import { getT } from "@/i18n/server";
import { ChangePasswordForm } from "./form";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Parolni almashtirish") };
}

export default async function ChangePasswordPage() {
  const t = await getT();
  const user = await getCurrentUser();
  if (!user) redirect("/api/auth/logout?expired=1");

  return (
    <div className="grid min-h-dvh place-items-center bg-muted/40 px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-6 flex justify-center">
          <Logo />
        </div>
        <div className="rounded-2xl border bg-card p-6 shadow-sm sm:p-8">
          <span className="grid size-12 place-items-center rounded-xl bg-gold/15 text-gold-foreground">
            <KeyRound className="size-6" />
          </span>
          <h1 className="mt-4 text-2xl font-bold text-primary">{t("auth.change.title")}</h1>
          <p className="mt-1 mb-6 text-sm text-muted-foreground">{t("auth.change.subtitle")}</p>
          <ChangePasswordForm />
        </div>
      </div>
    </div>
  );
}
