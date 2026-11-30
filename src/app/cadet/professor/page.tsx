import { Bot } from "lucide-react";
import { PageHeader } from "@/components/shell/app-shell";
import { ComingSoon } from "@/components/shell/stat-card";
import { getT } from "@/i18n/server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Professor AI") };
}

export default async function Page() {
  const t = await getT();
  return (
    <>
      <PageHeader title={t("Professor AI")} description={t("Savollaringizga AI ustoz javob beradi")} />
      <ComingSoon icon={Bot} title={t("Professor AI")} text={t("Professor AI shu yerda ishlaydi.")} />
    </>
  );
}
