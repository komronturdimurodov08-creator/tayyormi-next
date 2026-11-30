import "server-only";

/**
 * PDF va DOCX fayllardan matn ajratish.
 * Kutubxonalar faqat kerak bo'lganda yuklanadi (dynamic import) — sahifalar tez ochilsin.
 */

export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024; // Vercel so'rov chegarasi ~4.5 MB

export class ExtractError extends Error {}

export type SourceKind = "PDF" | "DOCX";

export function detectKind(fileName: string, mime: string): SourceKind | null {
  const name = fileName.toLowerCase();
  if (name.endsWith(".pdf") || mime === "application/pdf") return "PDF";
  if (name.endsWith(".docx") || mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document") {
    return "DOCX";
  }
  return null;
}

export async function extractText(kind: SourceKind, buffer: Buffer): Promise<string> {
  try {
    if (kind === "PDF") {
      const { PDFParse } = await import("pdf-parse");
      const { getData } = await import("pdf-parse/worker");
      // Serverless muhitda ham ishlashi uchun worker kodini to'g'ridan-to'g'ri beramiz
      PDFParse.setWorker(getData());
      const parser = new PDFParse({ data: new Uint8Array(buffer) });
      try {
        const result = await parser.getText();
        return result.text;
      } finally {
        await parser.destroy();
      }
    }
    const mammoth = await import("mammoth");
    const result = await mammoth.extractRawText({ buffer });
    return result.value;
  } catch (e) {
    console.error("extractText:", e);
    throw new ExtractError(
      kind === "PDF"
        ? "PDF'dan matn ajratib bo'lmadi. Fayl skaner (rasm) bo'lishi mumkin — matnni qo'lda kiriting."
        : "DOCX faylni o'qib bo'lmadi. Fayl buzilgan bo'lishi mumkin.",
    );
  }
}
