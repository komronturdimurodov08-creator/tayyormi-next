import { ListChecks } from "lucide-react";
import { PageHeader } from "@/components/shell/app-shell";
import { ComingSoon } from "@/components/shell/stat-card";
import { getT } from "@/i18n/server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Imtihonga tayyorgarlik") };
}

export default async function Page() {
  const t = await getT();
  return (
    <>
      <PageHeader title={t("Imtihonga tayyorgarlik")} description={t("Test va kazuslar orqali tayyorlaning")} />
      <ComingSoon icon={ListChecks} title={t("Imtihonga tayyorgarlik")} text={t("Imtihonga tayyorgarlik mashqlari shu yerda bo'ladi.")} />
    </>
  );
}
