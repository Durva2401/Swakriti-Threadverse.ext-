import "server-only";
import path from "node:path";
import os from "node:os";

/**
 * Free, offline OCR for scanned PDFs and photos of documents (tesseract.js,
 * English model shipped in node_modules, no API key, no network).
 * Accuracy is good for printed marksheets and certificates, weak for handwriting.
 */
const LANG_PATH = path.join(process.cwd(), "node_modules", "@tesseract.js-data", "eng", "4.0.0_best_int");
const MAX_PDF_PAGES = 3;

async function withWorker<T>(fn: (recognize: (img: Buffer) => Promise<string>) => Promise<T>): Promise<T> {
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("eng", 1, { langPath: LANG_PATH, cachePath: path.join(os.tmpdir(), "swakriti-ocr"), gzip: true });
  try {
    return await fn(async (img) => (await worker.recognize(img)).data.text);
  } finally {
    await worker.terminate();
  }
}

export async function ocrImage(bytes: Buffer): Promise<string> {
  return withWorker((recognize) => recognize(bytes));
}

/** Render the first pages of a PDF that has no text layer and read them. */
export async function ocrPdf(bytes: Buffer): Promise<string> {
  const { getDocumentProxy, renderPageAsImage } = await import("unpdf");
  const pdf = await getDocumentProxy(new Uint8Array(bytes));
  const pages = Math.min(pdf.numPages, MAX_PDF_PAGES);
  return withWorker(async (recognize) => {
    const out: string[] = [];
    for (let i = 1; i <= pages; i++) {
      const png = await renderPageAsImage(new Uint8Array(bytes), i, { canvasImport: () => import("@napi-rs/canvas"), scale: 2 });
      out.push(await recognize(Buffer.from(png)));
    }
    if (pdf.numPages > pages) out.push(`[Only the first ${pages} of ${pdf.numPages} scanned pages were read]`);
    return out.join("\n\n");
  });
}
