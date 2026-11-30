/** Hujjatning to'liq PDF nusxasi (public/docs). Import paytida manba_url sifatida saqlanadi. */
const KNOWN_PDFS: { match: string; src: string }[] = [{ match: "bojxona kodeksi", src: "/docs/bojxona-kodeksi.pdf" }];

export function documentPdf(doc: { title: string; sourceUrl: string | null }) {
  if (doc.sourceUrl?.toLowerCase().endsWith(".pdf")) return doc.sourceUrl;
  return KNOWN_PDFS.find((p) => doc.title.toLowerCase().includes(p.match))?.src ?? null;
}
