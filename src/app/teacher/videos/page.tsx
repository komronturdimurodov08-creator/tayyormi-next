import Link from "next/link";
import { Trash2 } from "lucide-react";
import { PageHeader } from "@/components/shell/app-shell";
import { requireRole } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { CreateVideoForm } from "./create-form";
import { deleteVideoAction } from "./actions";

export const metadata = { title: "Modda videolari" };
// Dialog yozish va ovozlash bir necha daqiqa olishi mumkin
export const maxDuration = 300;

export default async function VideosPage() {
  const user = await requireRole("TEACHER");
  const [documents, videos] = await Promise.all([
    db.legalDocument.findMany({ where: { structureId: user.structureId }, orderBy: { title: "asc" }, select: { id: true, title: true } }),
    db.articleVideo.findMany({
      where: { kind: "AI_GENERATED", article: { document: { structureId: user.structureId } } },
      orderBy: { createdAt: "desc" },
      include: { article: { select: { id: true, number: true, title: true } } },
    }),
  ]);

  return (
    <>
      <PageHeader
        title="Modda videolari"
        description="Modda raqamini kiriting: AI moddani o'qib, personajlar ishtirokidagi kazus yozadi va ovozlaydi"
      />
      <div className="space-y-6">
        {documents.length === 0 ? (
          <p className="rounded-xl border border-dashed bg-card p-6 text-sm text-muted-foreground">
            Avval «Normativ hujjatlar» bo&apos;limidan Bojxona kodeksini yuklang.
          </p>
        ) : (
          <CreateVideoForm documents={documents} />
        )}

        <div className="rounded-xl border bg-card shadow-xs">
          <div className="border-b p-4 font-semibold">Yaratilgan videolar ({videos.length})</div>
          {videos.length === 0 ? (
            <p className="p-6 text-sm text-muted-foreground">Hali video yaratilmagan</p>
          ) : (
            <ul className="divide-y">
              {videos.map((v) => (
                <li key={v.id} className="flex items-center gap-4 px-4 py-3">
                  <span className="grid h-9 min-w-12 shrink-0 place-items-center rounded-lg bg-primary px-2 text-sm font-bold text-gold tabular-nums">
                    {v.article.number}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{v.article.title}</p>
                    <p className="text-xs text-muted-foreground">{v.createdAt.toLocaleString("uz-UZ")}</p>
                  </div>
                  <Link href={`/teacher/videos/${v.article.id}`} className="text-sm text-primary hover:underline">
                    Ko&apos;rish
                  </Link>
                  <form action={deleteVideoAction.bind(null, v.id)}>
                    <button type="submit" aria-label="O'chirish" className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-destructive">
                      <Trash2 className="size-4" />
                    </button>
                  </form>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </>
  );
}
