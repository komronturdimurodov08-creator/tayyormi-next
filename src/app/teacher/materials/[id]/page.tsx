import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { getT } from "@/i18n/server";

export async function generateMetadata() {
  const t = await getT();
  return { title: t("Material") };
}

/** Material bo'laklarini ko'rish — o'qituvchi AI nimaga tayanishini aniq ko'radi. */
export default async function MaterialPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireRole("TEACHER");
  const t = await getT();
  const { id } = await params;
  const material = await db.material.findFirst({
    where: { id, topic: { subject: { structureId: user.structureId } } },
    include: {
      topic: { select: { title: true, order: true, subjectId: true } },
      chunks: { orderBy: { index: "asc" } },
    },
  });
  if (!material) notFound();

  return (
    <>
      <Link
        href={`/teacher/materials?subject=${material.topic.subjectId}`}
        className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> {t("Materiallar")}
      </Link>
      <h1 className="text-2xl font-bold text-primary">{material.title}</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {material.topic.order}. {material.topic.title} · {material.source}
        {material.fileName ? ` · ${material.fileName}` : ""} · {t("{n} bo'lak", { n: material.chunks.length })}
      </p>

      <ol className="mt-6 space-y-3">
        {material.chunks.map((c) => (
          <li key={c.id} className="rounded-xl border bg-card p-4 shadow-xs">
            <p className="mb-2 text-xs font-semibold tracking-wide text-gold-foreground uppercase">{t("{n}-bo'lak", { n: c.index })}</p>
            <p className="text-sm leading-relaxed whitespace-pre-line">{c.text}</p>
          </li>
        ))}
      </ol>
    </>
  );
}
