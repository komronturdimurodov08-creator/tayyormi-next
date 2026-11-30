import { ChartColumn } from "lucide-react";
import { PageHeader } from "@/components/shell/app-shell";
import { ComingSoon } from "@/components/shell/stat-card";
import { getT } from "@/i18n/server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Statistika") };
}

export default async function Page() {
  const t = await getT();
  return (
    <>
      <PageHeader title={t("Statistika")} description={t("Natijalaringiz va rivojlanishingiz")} />
      <ComingSoon icon={ChartColumn} title={t("Statistika")} text={t("Statistika shu yerda ko'rsatiladi.")} />
    </>
  );
}
