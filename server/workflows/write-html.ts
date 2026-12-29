import { Readable } from "node:stream";
import type { Result } from "../../shared/result.ts";
import { pdfDocumentSchema } from "../conversion/pdf-html/pdf-document-schema.ts";
import { renderBlocks } from "../conversion/pdf-html/render-blocks.ts";
import { renderPage } from "../conversion/pdf-html/render-page.ts";
import type { Draft } from "./ports.ts";
import type { Workspace } from "./workspace.ts";

const noText =
  "This PDF has no text, so it is probably a scan. Scans cannot be converted yet.";
const unreadable = "The PDF reader gave a result that could not be used.";

const fail = (message: string) =>
  ({ ok: false, failure: { code: "conversion-failed", message } }) as const;

/** Turns what the PDF reader wrote into an HTML page beside it. */
export async function writeHtml(
  { blobs, limits }: Workspace,
  pdfName: string,
  readerPath: string,
): Promise<Result<Draft>> {
  const report = await blobs.readJson(readerPath);
  if (!report.ok) return report;
  const document = pdfDocumentSchema.safeParse(report.value);
  if (!document.success) return fail(unreadable);
  const { pages } = document.data;
  const hasText = pages.some(({ blocks }) => blocks.some(({ text }) => text));
  if (!hasText) return fail(noText);
  const content = renderBlocks(document.data);
  const page = renderPage(pdfName.replace(/\.pdf$/i, ""), content);
  const path = `${readerPath}.html`;
  const source = Readable.from([Buffer.from(page)]);
  return blobs.writeDraft(source, path, limits.maxFileBytes);
}
