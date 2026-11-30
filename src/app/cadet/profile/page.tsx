import { PageHeader } from "@/components/shell/app-shell";
import { Card, CardContent } from "@/components/ui/card";
import { requireRole } from "@/lib/auth/session";
import { structureLabel } from "@/i18n";
import { getT } from "@/i18n/server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Mening profilim") };
}

export default async function ProfilePage() {
  const user = await requireRole("CADET");
  const t = await getT();
  const rows: [string, string][] = [
    [t("F.I.Sh."), user.fullName],
    [t("Login"), user.login],
    [t("Tuzilma"), structureLabel(t, user.structure.code, user.structure.name)],
    [t("Guruh"), user.group?.name ?? "—"],
  ];
  return (
    <>
      <PageHeader title={t("Mening profilim")} description={t("Shaxsiy ma'lumotlaringiz")} />
      <Card className="max-w-xl">
        <CardContent className="divide-y">
          {rows.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-3 text-sm">
              <span className="text-muted-foreground">{k}</span>
              <span className="font-medium">{v}</span>
            </div>
          ))}
          <a href="/change-password" className="block pt-3 text-sm font-medium text-primary hover:underline">
            {t("Parolni almashtirish")}
          </a>
        </CardContent>
      </Card>
    </>
  );
}
