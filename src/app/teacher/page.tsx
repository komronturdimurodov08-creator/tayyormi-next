import { BookOpen, CalendarClock, ClipboardCheck, Users } from "lucide-react";
import { PageHeader } from "@/components/shell/app-shell";
import { ComingSoon, StatCard } from "@/components/shell/stat-card";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getLocale, getT } from "@/i18n/server";
import { INTL_LOCALE } from "@/i18n";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("O'qituvchi paneli") };
}

export default async function TeacherHome() {
  const user = await requireRole("TEACHER");
  const t = await getT();
  const locale = await getLocale();
  const where = { structureId: user.structureId };
  const [subjects, topics, cadets, pending, nextControl] = await Promise.all([
    db.subject.count({ where }),
    db.topic.count({ where: { subject: where } }),
    db.user.count({ where: { ...where, role: "CADET", isBlocked: false } }),
    db.caseTask.count({ where: { status: "PENDING", topic: { subject: where } } }),
    db.controlEvent.findFirst({
      where: { subject: where, date: { gte: new Date(new Date().toDateString()) } },
      orderBy: { date: "asc" },
    }),
  ]);
  const daysLeft = nextControl ? Math.ceil((nextControl.date.getTime() - Date.now()) / 86_400_000) : null;

  return (
    <>
      <PageHeader title={t("Xush kelibsiz, {name}", { name: user.fullName.split(" ")[1] ?? user.fullName })} description={t("O'quv reja, materiallar va kazuslar boshqaruvi")} />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={BookOpen} label={t("Fanlar / mavzular")} value={`${subjects} / ${topics}`} />
        <StatCard icon={Users} label={t("Faol kursantlar")} value={cadets} />
        <StatCard icon={ClipboardCheck} label={t("Tasdiqlash kutilmoqda")} value={pending} tone="gold" />
        <StatCard
          icon={CalendarClock}
          label={t("Keyingi nazoratgacha")}
          value={daysLeft != null ? t("{n} kun", { n: daysLeft }) : "—"}
          hint={nextControl ? nextControl.date.toLocaleDateString(INTL_LOCALE[locale]) : undefined}
        />
      </div>
      <div className="mt-6">
        <ComingSoon
          icon={BookOpen}
          title={t("Fanlar, materiallar va normativ hujjatlar")}
          text={t("Bu bo'limlar 3-bosqichda qo'shiladi: mavzular, PDF/DOCX yuklash, Bojxona kodeksi importi.")}
        />
      </div>
    </>
  );
}
