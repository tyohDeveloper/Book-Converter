import { Readable } from "node:stream";
import type { Result } from "../../shared/result.ts";
import { docxStyle } from "../conversion/docx-html/docx-style.ts";
import { hasContent } from "../conversion/docx-html/has-content.ts";
import { removeUnsafeLinks } from "../conversion/docx-html/remove-unsafe-links.ts";
import { renderPage } from "../conversion/pdf-html/render-page.ts";
import type { Draft } from "./ports.ts";
import type { Workspace } from "./workspace.ts";

const message = "This Word file has nothing that can be converted.";

/** Turns the content pandoc wrote into a complete HTML page beside it. */
export async function writeDocxHtml(
  { blobs, limits }: Workspace,
  docxName: string,
  contentPath: string,
): Promise<Result<Draft>> {
  const content = await blobs.readText(contentPath);
  if (!content.ok) return content;
  if (!hasContent(content.value)) {
    return { ok: false, failure: { code: "conversion-failed", message } };
  }
  const title = docxName.replace(/\.docx$/i, "");
  const page = renderPage(title, removeUnsafeLinks(content.value), docxStyle);
  const source = Readable.from([Buffer.from(page)]);
  return blobs.writeDraft(source, `${contentPath}.html`, limits.maxFileBytes);
}
